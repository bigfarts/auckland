// Exercise the shipped observations and the actual kerb mesh at walk and
// district detail. No original GeoTIFFs or orthophotos are needed here.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {crossingObservation,reading} from '../src/auckland/streetscape-vehicle-survey.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {frontageFences} from '../src/auckland/streetscape-fronts.js'
import {roadLayers} from '../src/auckland/paving.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {finishFor} from '../src/auckland/access-surface.js'
import records from '../src/auckland/streetscape-vehicle-data.js'

const counts={grass:0,tone:0,lane:0,pad:0,align:0}
for(const raw of Object.values(records)){
  const bytes=Buffer.from(raw,'base64')
  assert.equal(bytes.length%8,0)
  const seen=new Set()
  for(let i=0;i<bytes.length;i+=8){
    const index=bytes.readUInt16LE(i)
    assert(!seen.has(index))
    seen.add(index)
    const {kind,tone,t}=reading(bytes.readUInt16LE(i+6))
    assert(kind in counts)
    if(kind==='tone')assert(tone>0&&tone<=3)
    if(kind==='grass'||kind==='tone')assert.equal(t,0)
    counts[kind]++
  }
}
assert(counts.grass>500&&counts.pad+counts.lane>220&&counts.tone>150)
console.log(counts)

const {world,area}=district()
function lip(b,x,z){
  const {p,i}=b.batches.get('kerb')
  let y=-Infinity
  for(let j=0;j<i.length;j+=3){
    const a=i[j]*3,l=i[j+1]*3,r=i[j+2]*3
    const ax=p[a],az=p[a+2]
    const u=x-b.ox-ax,v=z-b.oz-az
    if(Math.abs(u)>3||Math.abs(v)>3)continue
    const lx=p[l]-ax,lz=p[l+2]-az,rx=p[r]-ax,rz=p[r+2]-az
    const det=lx*rz-rx*lz
    if(Math.abs(det)<1e-10)continue
    const g=(u*rz-v*rx)/det,h=(lx*v-lz*u)/det
    if(Math.min(g,h,1-g-h)<-.000006)continue
    y=Math.max(y,g*p[l+1]+h*p[r+1]+(1-g-h)*p[a+1])
  }
  return y-groundAt(b,x,z)
}

// Recover the previous endpoint on the road's first tangent. On a bend
// either the whole approach fell short, or only its outside shoulder did.
function checkBend(q,p,issue){
  const {ax,az,bx,bz,half}=p
  const len=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/len,tz=(bz-az)/len
  const depth=(ax-q.x)*q.nx+(az-q.z)*q.nz
  const along=((p.side?-.586:-.68)-depth)/(tx*q.nx+tz*q.nz)
  const gap=(s,w)=>sealDistance(world,ax+s*tx+w*tz,az+s*tz-w*tx,4)
  assert(along<len-.28)
  if(issue==='short')assert(gap(along,0)>.53)
  else assert(Math.max(gap(along,half),gap(along,-half))>.53)
  assert(gap(len,-half)<.061&&gap(len,half)<.061)
}

let probes=0
function checkKerb(b,p,paths,id){
  const {items,kerbs}=roadLayers(b)
  createKerbs(b,kerbs,new Uint8Array(512*512*4),512,items,paths,[],(x,z)=>groundAt(b,x,z))
  const {ax,az,bx,bz,half}=p
  const len=Math.hypot(bx-ax,bz-az),nx=(ax-bx)/len,nz=(az-bz)/len
  for(const off of [-.55,0,.55]){
    const x=bx+off*nz*half,z=bz-off*nx*half
    let lo=-.24,hi=Math.min(len,4.5)
    const gap=s=>sealDistance(world,x+nx*s,z+nz*s)
    assert(gap(lo)<0&&gap(hi)>0,'No through crossing '+id)
    for(let i=0;i<19;i++){
      const mid=(lo+hi)*.5
      if(gap(mid)>0)hi=mid
      else lo=mid
    }
    const h=lip(b,x+lo*nx,z+lo*nz)
    assert(h>.008&&h<.041,'Uncut kerb '+id+' '+h)
    probes++
  }
}

const samples=[
  [3925814,8727,799,'short'],       // Grampian Road
  [3764666,-9831,5601,'short'],     // West Coast Road
  [4012677,818,2824,'short'],       // Ngauruhoe Street
  [3834040,-6535,-9331,'shoulder'], // Greenhithe Road
  [3714687,-11194,5835,'shoulder'], // Meynell Court
  [4003512,9817,3390,'shoulder'],   // Holland Avenue
  [3963175,-674,-1322,'pad',-5.625],
  [4037880,-2319,-346,'pad',-4.25],
  [3968535,-219,2780,'pad',7.875],
  [3932653,-3781,434,'lane',8.5],
  [3969215,-1182,2823,'lane',7],
  [3759273,-224,7612,'align',2.212],
  [3961381,-585,-828,'tone',2],
  [3978251,-675,341,'grass']
]
for(const [id,x,z,kind,want] of samples){
  area(x,z,341)
  const m=[...world.houses(x,z,45)].find(m=>m.id===id)
  assert(m,'Missing owner '+id)
  for(const level of [0,1]){
    const size=level?120:60
    const b=new District(world,x-size*.5,z-size*.5,size,level,1)
    const q=frontagePlan(b,m),p=q?.drive
    assert(q&&!q.observed&&!q.lane&&!q.shared,'Access frame '+id)
    const paths=accessPaths(b,5)
    if(kind==='grass'){
      assert(!p&&q.foot&&paths.includes(q.foot)&&!q.paths.some(p=>p.drive),'Unbroken lawn '+id)
      continue
    }
    assert(p&&!p.joined&&paths.includes(p),'Approach '+id)
    assert(sealDistance(world,p.bx,p.bz,2)<-.08)
    if(kind==='short'||kind==='shoulder')checkBend(q,p,kind)
    else if(kind==='tone'){
      assert.equal(p.driveTone,want)
      assert(p.fullPaving&&!finishFor(p).strips)
      const code=crossingObservation(q)
      assert.equal(reading(code).kind,'tone')
      assert.equal(crossingObservation({...q,x:q.x+.5}),undefined,'Stale street frame')
    }else{
      assert(Math.abs(p.t-want)<.02,'Gate '+id+' '+p.t)
      assert(p.t>q.lot.left+p.half&&p.t<q.lot.right-p.half)
      assert(p.fullPaving&&Math.abs(p.t-q.foot.t)>p.half+.24)
      if(kind==='align'){
        const door=q.f.garage||q.f.wing.garage
        assert(Math.hypot(door.x-p.ax,door.z-p.az)<.002)
      }else{
        assert(kind==='pad'?p.pad:p.side)
        const fences=frontageFences(b,6)
        for(let i=0;i<=24;i++){
          const u=p.ax+(p.bx-p.ax)*i/24,v=p.az+(p.bz-p.az)*i/24
          assert(!world.blocked(u,v,.78),'Blocked by house '+id)
          assert(!fences.some(e=>nearSegment(u,v,e.ax,e.az,e.bx,e.bz)<.82**2),'Closed gate '+id)
        }
      }
    }
    if(!level)checkKerb(b,p,paths,id)
  }
}
console.log(probes,'kerb heights sampled across vehicle approaches')
