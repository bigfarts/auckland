// Regression checks for public walks, entrance masks and curved verges.
// node test/footways.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {returnPaths} from '../src/auckland/streetscape-turns.js'
import {concreteRun} from '../src/auckland/streetscape-concrete.js'
import {measuredWalks} from '../src/auckland/streetscape-measured-walks.js'
import {streetFootway} from '../src/auckland/streetscape-walkway.js'
import {boundaries} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {hardstandTypes} from '../src/auckland/streetscape-hardstand.js'
import hardstands from '../src/auckland/streetscape-hardstand-data.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {footwayOffset,vergeLanes} from '../src/auckland/streetscape-verge.js'
import offsets from '../src/auckland/streetscape-berm-offsets.js'
import bermData from '../src/auckland/streetscape-berm-data.js'
import {bermSegments} from '../src/auckland/streetscape-berms.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {roadLayers} from '../src/auckland/paving.js'
import {Region,nearSegment} from '../src/auckland/world.js'

const {world,area,get}=district()
function site(x,z){
  area(x,z,365)
  return new District(world,x-60,z-60,120,0,1)
}

// The two mapped sides run in opposite directions. Extra flags must
// survive repeated decoding by the streaming worker and the main thread.
for(const [id,bit,x,z,street,way] of [
  [7634112,512,5048,4240,'Somerfield Street',1528962331],
  [27009449,256,3412,6198,'Taiere Terrace',1563812862]
]){
  const test=[id,7,854,2,128|768|1024|4096]
  const before=test[4]
  measuredWalks([test])
  measuredWalks([test])
  assert.equal(test[4],before-bit)
  const b=site(x,z)
  const road=roadLayers(b).items.find(t=>t.id===id)
  assert.equal(road.flags&bit,0)
  const [u,v]=world.spawn(x,z,false,street)
  const walk=world.roadAt(u,v,.33,streetFootway,true)
  assert.equal(walk?.road.id,way)
  assert(sealDistance(world,u,v,2)>.78)
  assert(!world.blocked(u,v,.66))
}

// Same first node in four neighbouring sheets, but only one has the
// complete line. This section used to end halfway around the curve.
const shared=roadLayers(site(10821.457,15599.275)).items.filter(r=>r.id===1223341130)
assert.equal(shared.length,1)
assert.equal(shared[0].p.length,20)

// Indexed by area position on the original sheet, never by the
// smaller list that happens to intersect a rolling camera tile.
for(const key of process.argv.includes('--all')?Object.keys(hardstands):['0_-1','-10_-3']){
  const tile=get(key)
  const types=hardstandTypes(tile)
  assert.equal(types,hardstandTypes(tile))
  for(const n of hardstands[key]){
    assert.equal(tile.a[Math.abs(n)-1][0],7)
    assert.equal(types[Math.abs(n)-1],Math.sign(n))
  }
}
const cbd=roadLayers(site(865.8749,-1059.2971))
const harbour=get('0_-1')
assert.equal(cbd.areas.find(a=>a.p===harbour.a[990][2]).finish,1)
assert.equal(hardstandTypes(harbour)[983],-1)
assert.equal(hardstandTypes(harbour)[984],0)

// Check every encoded line independently of the currently resident
// survey sheets. Include the longest bend over a sheet boundary.
let strips=0,planted=0
for(const key of Object.keys(bermData)){
  const [i,j]=key.split('_').map(Number),x=i*1200,z=j*1200
  const local=new Region(new Map([[key,{i,j,x,z}]]))
  for(const {ax,az,bx,bz,half,grass} of bermSegments(local,x+600,z+600,666)){
    assert(half>=.31&&half<3)
    assert(Math.hypot(ax-bx,az-bz)>.065)
    for(const a of [ax,bx])assert(a>=x-43&&a<=x+1243)
    for(const b of [az,bz])assert(b>=z-43&&b<=z+1243)
    if(grass)planted++
    else strips++
  }
}
assert(strips>16000&&planted>2000)
for(const [token,cm] of offsets){
  assert(cm>=100&&cm<=118)
  assert.equal(footwayOffset({k:6,id:Math.abs(token)},Math.sign(token)),cm*.01)
}
for(const [x,z,grass] of [[864.16,-1063.14,false],[867.53,-1061.69,false],
  [1136.89,1619.33,false],[1133.38,1620.38,false],[-1649.9,-9956.83,true]]){
  area(x,z,226)
  assert([...bermSegments(world,x,z,15)].some(p=>p.grass===grass&&
    nearSegment(x,z,p.ax,p.az,p.bx,p.bz)<(p.half-.16)**2))
}
const woodson=world.roadAt(-1646.7654,-9948.5031,10,r=>r.id===72536995)
assert(woodson)
const [lane,opposite]=vergeLanes(woodson.road)
assert(nearSegment(-1646.7654,-9948.5031,lane.ax,lane.az,lane.bx,lane.bz)<.04)
assert(nearSegment(-1646.7654,-9948.5031,opposite.ax,opposite.az,opposite.bx,opposite.bz)>100)
assert(sealDistance(world,-1646.7654,-9948.5031,2)>.96)

// A stem observed in the point cloud moved the mouth of each of
// these paths or crossings. Neither end may disappear into a tree.
for(const [id,x,z,drive] of [[3923048,-7.6,-162.75,true],[3911556,-1642,-6111,false],
  [1021616,-1503,42764,false],[4184790,19264,24189,false],[4232906,19285,24445,false],
  [-339847550,5143,-3810,true]]){
  const b=site(x,z)
  const m=[...world.houses(x,z,26)].find(m=>m.id===id)
  const q=frontagePlan(b,m)
  const p=drive?q.drive:q.foot
  assert(p&&!trunkInPath(p.ax,p.az,p.bx,p.bz,p.half,world))
}

const bulb=site(-5249.601,31129.806)
const loop=roadLayers(bulb).items.find(q=>q.id===145516711)
assert(returnPaths(loop.k,loop.flags,loop.w*.5,loop.p))
const vela=[...world.houses(bulb.cx,bulb.cz,30)].find(m=>m.id===4262465)
const q=frontagePlan(bulb,vela)
assert(q.foot&&q.drive&&q.drive.landing)
assert(sealDistance(world,q.drive.bx,q.drive.bz,2)<0)
assert(Math.abs(sealDistance(world,q.foot.bx,q.foot.bz,3)-q.path)<.13)

let connections=0
for(const [id,x,z,n] of [[3720614,-8716.3,-6965.05,6],[-827802917,-8703.95,-6894.55,5],
  [-827802920,-8653,-6910,3],[-155259272098,-9971.4,2018.75,4]]){
  const b=site(x,z)
  const m=[...world.houses(x,z,42)].find(m=>m.id===id)
  const f=frontage(b,m),main=frontagePlan(b,m)
  assert.equal(f.units.length,n)
  const entries=[main,...main.terraces]
  assert.equal(entries.length,n)
  if(id===3720614)boundaries(b,survey(b,42))
  for(const row of entries){
    assert(row.foot&&row.entry&&main.allPaths.includes(row.foot))
    assert.equal(row.allPaths,main.allPaths)
    for(const path of row.paths)if(path.porch)assert.equal(path.entryPath,row.foot)
    assert.equal(row.f.door,row.unit.door)
    assert.equal(row.f.number,row.unit.number)
    if(id===-155259272098)assert(row.shared&&row.road.id===1339803984)
    const {ax,az,bx,bz}=row.foot
    assert(nearSegment(row.entry.x,row.entry.z,ax,az,bx,bz)<.125**2)
    for(let j=1;j<=12;j++){
      const t=j/12
      assert(!world.blocked(ax+(bx-ax)*t,az+(bz-az)*t,.21,h=>h.id!==m.id))
    }
    // At this Hobsonville terrace the boxes and screens can appear
    // directly in front of a stair when viewed from across the road.
    // Test all actual panels against the centre of each walking line.
    if(id===3720614){
      const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
      for(const {p,i} of b.batches.values())for(let j=0;j<i.length;j+=3){
        let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity,top=-Infinity
        let x,z
        for(let h=0;h<3;h++){
          const k=i[j+h]*3
          x=p[k]+b.ox;z=p[k+2]+b.oz
          const u=((x-ax)*dx+(z-az)*dz)/len
          const v=((x-ax)*dz-(z-az)*dx)/len
          left=Math.min(left,v);right=Math.max(right,v)
          near=Math.min(near,u);far=Math.max(far,u)
          top=Math.max(top,p[k+1])
        }
        if(near>len-.14||far<.07||left>.54||right<-.54)continue
        assert(top<groundAt(b,x,z)+.36,'screen obstructs '+row.f.number)
      }
    }
    connections++
  }
}

// Joint coverage is encoded in red values below the road threshold. A
// material boundary in the middle must remain intact, even at a bend.
let texels=0
for(const angle of [0,Math.PI/2,-.773]){
  const b={ox:-4,oz:-4,size:8},res=576
  const canvas=new Uint8Array(res*res*4)
  const at=(x,z)=>4*(Math.floor((x+6)*48)+res*Math.floor((z+6)*48))
  const tx=Math.cos(angle),tz=Math.sin(angle)
  const sample=(u,v)=>at(u*tx+v*tz,u*tz-v*tx)
  for(let y=0;y<res;y++)for(let x=0;x<res;x++){
    const k=4*(x+res*y)
    const across=((x+.5)-res/2)*tz-((y+.5)-res/2)*tx
    canvas[k+1]=Math.abs(across)<56?255:32
    canvas[k+3]=255
  }
  const privatePath=sample(0,.42),road=sample(0,-.56)
  canvas[privatePath+2]=8
  canvas[road]=255
  concreteRun(b,canvas,res)(-5*tx,-5*tz,5*tx,5*tz,0,2,1.56,101)
  for(let i=0;i<canvas.length;i+=4){
    if(i===privatePath||canvas[i+1]===32)assert.equal(canvas[i],0)
    else if(i===road)assert.equal(canvas[i],255)
    else if(canvas[i]){texels++;assert(canvas[i]<=44)}
    assert.equal(canvas[i+3],255)
  }
  for(const side of [-1.047,.09,1.027])for(const u of [-3,-1,1,3]){
    const joint=Math.max(...[-.013,0,.013].map(d=>canvas[sample(u+d,side)]))
    assert(joint>canvas[sample(u+.3,side)]+3)
  }
}
assert(texels>125000)

// A poured berm may continue the footway into a wide shopping strip.
// Extend the same transverse cut, plus its side joints, only into G254.
// A private crossing interrupts that joint even on a continuous pour.
for(const angle of [0,Math.PI/2,-.773]){
  const b={ox:-5,oz:-5,size:10},res=672
  const mask=new Uint8Array(res*res*4)
  const tx=Math.cos(angle),tz=Math.sin(angle)
  const sample=(u,v)=>4*(Math.floor((7+u*tx+v*tz)*48)+Math.floor((7+u*tz-v*tx)*48)*res)
  for(let y=0;y<res;y++)for(let x=0;x<res;x++){
    const k=4*(x+res*y)
    const dx=x+.5-res/2,dz=y+.5-res/2
    const u=(dx*tx+dz*tz)/48,v=(dx*tz-dz*tx)/48
    mask[k+1]=Math.abs(v)<.845?255:v>.845&&v<4.612?(Math.abs(u-1)<.612?219:254):32
  }
  const run=concreteRun(b,mask,res,true)
  run(-5*tx,-5*tz,5*tx,5*tz,0,2,1.69,101)
  for(let i=0;i<mask.length;i+=4){
    const g=mask[i+1]
    if(g===32||g===219)assert.equal(mask[i],0)
    else assert(mask[i]<=44)
    assert.equal(mask[i+2],0)
    assert.equal(mask[i+3],0)
  }
  for(const side of [.6,1.5,3.4,4.26]){
    const joint=Math.max(...[-.013,0,.013].map(d=>mask[sample(-1+d,side)]))
    assert(joint>mask[sample(-1.3,side)]+3)
  }
  for(const side of [.845,2.535,4.225]){
    const joint=Math.max(...[-.013,0,.013].map(d=>mask[sample(-.4,side+d)]))
    assert(joint>mask[sample(-.4,side-.27)]+4)
  }
}
console.log({sharedPath:shared[0].id,garage:vela.id,connections,texels,strips,planted,offsets:offsets.size})
