// node test/frontage-courts.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {homes} from '../src/auckland/homes.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {nearSegment} from '../src/auckland/world.js'
import {finishFor} from '../src/auckland/access-surface.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import provisional from '../src/auckland/architecture-court-data.js'
import measured from '../src/auckland/architecture-court-observations.js'
import garageSides from '../src/auckland/architecture-garage-data.js'
import {hasEntry} from '../src/auckland/architecture-entrances.js'

import {districtHeights} from './district-heights.mjs'
import {roadLayers} from '../src/auckland/paving.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {groundAt} from '../src/auckland/streetscape-height.js'

// A gate in a fence can move without a corresponding change to the
// cut through the raised road edge. Cast vertical rays onto the actual
// kerb triangles at the centre and both shoulders of the running strip.
function verifyLips(b,paths,drive,old){
  const {items,kerbs}=roadLayers(b),cuts=markings(b).cuts
  const ground=(x,z)=>groundAt(b,x,z)
  createKerbs(b,kerbs,new Uint8Array(512*512*4),512,items,paths,cuts,ground)
  const cast=districtHeights([b])
  function hit({ax,az,bx,bz},offset){
    const dx=ax-bx,dz=az-bz,length=Math.hypot(dx,dz)
    const x=bx+dz*offset/length,z=bz-dx*offset/length
    let best=1.54,point
    for(const {x:ox,z:oz,rings} of kerbs)for(const ring of rings){
      for(let i=2;i<ring.length;i+=2){
        const a=ox+ring[i-2]*.02,c=oz+ring[i-1]*.02
        const u=ox+ring[i]*.02-a,v=oz+ring[i+1]*.02-c,det=v*dx-u*dz
        if(Math.abs(det)<1e-6)continue
        const edge=(dz*(a-x)-dx*(c-z))/det
        if(edge<-.0001||edge>1.0001)continue
        const along=(v*(a-x)-u*(c-z))/det*length
        if(Math.abs(along-.68)>=best)continue
        best=Math.abs(along-.68)
        point={x:a+u*edge+dx/length*.043,z:c+v*edge+dz/length*.043}
      }
    }
    assert(point,'Drive did not reach kerb near '+[x,z])
    let y=-Infinity
    cast(point.x,point.z,(kind,h)=>{if(kind==='kerb')y=Math.max(y,h)})
    return {...point,rise:y-ground(point.x,point.z)}
  }
  if(drive)for(const f of [-.86,0,.86]){
    const {x,z,rise}=hit(drive,f*drive.half)
    assert(rise>.01&&rise<.047,'Missing verge ramp at '+[x,z,rise])
  }
  if(!old)return
  const {x,z,rise}=hit(old,0)
  // Do not demand a full-height lip where another entrance or a
  // separate public pedestrian landing still crosses that same point.
  if(paths.some(p=>p.drive&&!p.joined&&nearSegment(x,z,p.ax,p.az,p.bx,p.bz)<(p.half+.854)**2))return
  if(cuts.some(c=>Math.hypot(x-c.x,z-c.z)<c.width*.5+.91))return
  assert(rise>.12&&rise<.165,'Former drive cut remained at '+[x,z,rise])
}

// Absolute kerb targets in the original parcel frame. They must still
// match when the rendered door moves to a different wing of the house.
const crossings=[
  [-184261125424,24743.07,3547.11],
  [-184261124041,24743.64,3563.59],
  [-184260909860,24585.66,3584.71],
  [-184260900036,24584.38,3558.41],
  [-182263318480,22446.28,4582.97],
  [-182262971016,22234.67,4345.91],
  [-182262909401,22146.27,4319.38],
  [-182262818424,22130.06,4345.67],
  [-182262773593,22047.48,4308.79],
  [-182262769205,22095.83,4128.34],
  [-182262735584,22055.47,4082.17],
  [-179293466166,18990.08,21884.34],
  [-179293463214,18961.68,21716.61],
  [-177299455766,16578.71,26277.52],
  [-177280755541,16069.64,15238.68],
  [-176295238579,15186.62,23700.30],
  [-176274821518,14920.84,11836.52],
  [-175318437063,13431.52,37403.47],
  [-175278971710,13815.43,13212.02],
  [-173309539589,11840.84,32110.98],
  [-173309493166,11803.30,31881.80],
  [-165158932497,1775.79,-58759.85],
  [-163234854952,-659.65,-12317.36],
  [-161228372225,-3395.53,-15649.30],
  [-160210586714,-4477.28,-27568.23],
  [-158207682220,-6087.15,-29272.54],
  [-157245651716,-7290.69,-6152.79],
  [-157245251376,-7603.90,-6109.51],
  [-157245031578,-7757.02,-6109.76],
  [-154251453421,-11026.52,-3467.96],
  [-152259323264,-13521.26,1387.82],
  [-147239301059,-19572.69,-10422.03],
  [2635305,-14207.73,-10547.47],
  [3659236,-12047.73,-3491.29],
  [3676594,-3801.26,6777.65],
  [3687917,-9386.07,-5590.18],
  [3721917,-8532.31,298.50],
  [3833524,-5830.09,-9528.86],
  [3875185,-4894.99,-10652.57],
  [3876266,-5247.25,-11557.98],
  [4045378,13666.30,7293.50],
  [4054879,15547.03,9321.73],
  [4055861,14716.06,9259.73],
  [4069244,14912.92,4063.64],
  [4100525,14745.12,13702.92],
  [4105736,23118.63,3411.72],
  [4112729,22334.05,4064.81],
  [4113214,22365.71,4169.12],
  [4113238,22479.72,4205.31],
  [4114094,21815.23,3660.08],
  [4122819,4290.97,11174.06],
  [4179839,18604.51,22002.50],
  [4243497,-2424.44,42373.42],
  [4250476,6177.13,36478.09],
  [4250720,6303.11,36656.28],
  [4257114,-2786.38,43044.37],
  [4850482,10989.17,38433.63],
  [4921020,14583.68,37096.37],
  [5211007,6113.08,36766.45],
  [5362810,10650.77,38542.32]
]

// Cast orthographic rays between the jambs, in garage coordinates.
// A bay guessed on one face and then moved to another must have a
// recessed leaf and no residual cladding or foundation across the cut.
function recess(packet,g,low){
  const {x,z,nx,nz}=g
  const scans=[-.37,0,.37].flatMap(k=>[.245,.55,1.43,1.749].map(y=>({u:k*g.w,v:y,depth:-1})))
  for(const {id,p,i} of packet.parts){
    if(id==='archRecess')continue // transparent ambient contact decals
    const local=new Float32Array(p.length)
    for(let j=0;j<p.length;j+=3){
      const a=p[j]+packet.x-x,b=p[j+2]+packet.z-z
      local[j]=a*nz-b*nx
      local[j+1]=p[j+1]-low-g.y
      local[j+2]=a*nx+b*nz
    }
    for(let j=0;j<i.length;j+=3){
      const a=i[j]*3,b=i[j+1]*3,c=i[j+2]*3
      if(Math.max(local[a+2],local[b+2],local[c+2])<-.38||
         Math.min(local[a+2],local[b+2],local[c+2])>.095)continue
      const u=local[a],v=local[a+1],d=local[a+2]
      const s=local[b]-u,t=local[b+1]-v,m=local[c]-u,n=local[c+1]-v
      const det=s*n-t*m
      if(Math.abs(det)<1e-7)continue
      for(const p of scans){
        const q=((p.u-u)*n-(p.v-v)*m)/det,w=((p.v-v)*s-(p.u-u)*t)/det
        if(q<-.00001||w<-.00001||q+w>1.00001)continue
        const hit=d+(local[b+2]-d)*q+(local[c+2]-d)*w
        if(hit<.092)p.depth=Math.max(p.depth,hit)
      }
    }
  }
  return scans.map(p=>p.depth)
}

const {world,area}=district()
let moved=0,added=0,omitted=0,courts=0,wings=0,recesses=0,triangles=0,previous=0,now=0
for(const [id,x,z] of crossings){
  const records=id>0?measured:provisional
  area(x,z,185)
  const m=[...world.houses(x,z,49,true)].find(a=>a.id===id),code=records.get(id)
  assert(m&&m.r[6]===1&&(id< -1e11||id>0)&&code&&code[0]===structureStamp(m.r))
  const sample=k=>new District(world,x-32,z-32,64,k,1)
  records.delete(id)
  let old
  try{old=frontagePlan(sample(0),{...m})}
  finally{records.set(id,code)}
  assert(old&&!old.f.court)
  if(id>0){
    assert(!hasEntry(m)&&!garageSides.has(id))
    assert(old.lot.guide&&!old.lot.guide.apron&&!old.lot.guide.height)
    assert(old.road.id===code[1]&&!old.observed&&!old.f.units)
    if(old.drive)assert(Math.abs((old.drive.bx-x)*old.tx+(old.drive.bz-z)*old.tz)>2.59)
  }
  for(const level of [0,1]){
    const b=sample(level)
    const q=frontagePlan(b,m)
    assert(q?.lot&&!q.shared&&!q.unit&&!q.observed&&!q.lane)
    const {foot,drive,f}=q,c=f.court,g=f.garage||f.wing?.garage
    assert(c&&foot&&f.door&&f.door.head-f.door.y>=2.114)
    if(g){
      assert(drive&&!drive.side&&!drive.joined&&drive.fullPaving&&!finishFor(drive).strips)
      assert(Math.hypot(g.x-drive.ax,g.z-drive.az)<.011)
      assert(Math.abs((drive.bx-x)*q.tx+(drive.bz-z)*q.tz)<.19)
      assert(Math.min(drive.t-q.lot.left,q.lot.right-drive.t)>drive.half+.125)
      if(!level){
        if(old.drive){
          previous+=Math.abs((old.drive.bx-x)*q.tx+(old.drive.bz-z)*q.tz)
          now+=Math.abs((drive.bx-x)*q.tx+(drive.bz-z)*q.tz)
          moved++
        }else added++
        if(f.wing)wings++
      }
    }else{
      assert(!drive&&!foot.joined&&old.drive)
      assert(Math.sqrt(nearSegment(x+q.nx*q.rim,z+q.nz*q.rim,foot.ax,foot.az,foot.bx,foot.bz))<.38)
      if(!level)omitted++
    }
    if(c.depth){
      const pad=q.paths.find(p=>p.pad)
      assert(pad&&foot.joined&&pad.drive&&pad.fullPaving)
      assert(nearSegment(foot.bx,foot.bz,pad.ax,pad.az,pad.bx,pad.bz)<pad.half**2)
      if(!level)courts++
    }
    const paths=accessPaths(b,5),walls=boundaryRuns(b,6)
    for(const p of q.paths){
      const {ax,az,bx,bz,half}=p
      assert(paths.includes(p))
      assert(!trunkInPath(ax,az,bx,bz,half,world))
      const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.314)
      for(let i=1;i<=n;i++){
        const u=ax+(bx-ax)*i/n,v=az+(bz-az)*i/n
        assert(!world.blocked(u,v,half*.934,r=>r.id!==m.id))
        assert(!walls.some(s=>nearSegment(u,v,s.ax,s.az,s.bx,s.bz)<.377**2))
      }
    }
    if(!level)verifyLips(b,paths,drive,old.drive)
    const house=new District(world,m.x-.05,m.z-.05,.1,level,1)
    homes(house)
    const packet=house.finish()
    assert(packet.parts.length)
    for(const mesh of packet.parts){
      assert(mesh.p.every(Number.isFinite)&&mesh.u.every(Number.isFinite))
      assert(mesh.i.every(v=>v<mesh.p.length/3))
      triangles+=mesh.i.length/3
    }
    if(g){
      const depths=recess(packet,g,m.r[2]*.1)
      assert(depths.every(v=>v>-.288&&v<-.078),'Expected recessed shutter at '+[id,level,depths])
      recesses+=depths.length
    }
  }
}
assert.equal(provisional.size,crossings.filter(q=>q[0]<0).length)
assert.equal(measured.size,crossings.filter(q=>q[0]>0).length)
assert(courts>0&&wings>0&&moved>0&&added>0&&omitted>0&&now<previous*.12)
console.log({moved,added,omitted,courts,wings,recesses,triangles,meanOld:previous/moved,meanNew:now/moved})
