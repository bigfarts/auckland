// node test/station-drury-park.mjs [--mesh]
// Measured perimeter and access lanes, inferred stall striping. The
// public capacity includes the nine mobility bays, not motorcycles.
import assert from 'node:assert/strict'
import {stations,groundPoint} from '../src/auckland/station-index.js'
import {gatePosition,druryPark,parkReaders} from '../src/auckland/station-drury-plan.js'
import {stationMeshes} from '../src/auckland/station-build.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {within,nearSegment} from '../src/auckland/world.js'
import {inLot,lotPoint} from '../src/auckland/station-drury-grade.js'
import {drurySite} from '../src/auckland/station-drury-site.js'
import {stationLights} from '../src/auckland/station-lights.js'
import {dropOff,druryMasts,druryBays,druryBeds,druryLotAt,bayCorners} from '../src/auckland/station-drury-bays.js'
import {druryFrame,druryParked} from '../src/auckland/station-drury-cars.js'
import {streetParking,roadsideCars} from '../src/auckland/parking.js'
import {bayFrame} from '../src/auckland/parking-bay.js'
import {intersects} from '../src/auckland/fleet.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {body,common,conflict,inSpace,contacts,overlaps} from '../scripts/auckland/parking_rules.mjs'
import {addPages,insert,neighbour,scanPage} from '../scripts/auckland/parking_collision.mjs'

const {world,area,get}=district()
const [X,Z]=lotPoint(70,42)
area(X,Z,560)
const tile=get('14_23')
const mesh=process.argv.includes('--mesh')
function block(x,z,level=0){return new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,level,1)}
assert.equal(druryLotAt(block(X,Z)),tile)
assert.equal(druryLotAt(block(17368,27854)),undefined)
const testSheet=f=>druryLotAt({cx:X,cz:Z,size:60,region:{near:()=>[f]}})
const boundary=structuredClone(tile.a)
boundary[34][2][6]++
assert.equal(testSheet({...tile,a:boundary}),undefined)
const roads=structuredClone(tile.r)
roads.find(r=>r[0]===1546506151)[7][1]++
assert.equal(testSheet({...tile,r:roads}),undefined)
const updated=[...tile.a,[7,'',[7630,2652,7649,2657,7666,2611,7647,2606,7630,2652]]]
assert.equal(testSheet({...tile,a:updated}),undefined)
const present=new Set(tile.b.map(r=>r[0]))
for(const id of [4239584,4239586,4239590,4239591,4239592,4239593,4239594,4239595,4239784,4239786,4239790,4239792]){
  assert(!present.has(id),'superseded building '+id)
}
for(const id of [4239788,4239815,4239817])assert(present.has(id),'removed adjacent building '+id)
const old=[4239584,[8626,2338,8721,2349,8714,2410,8619,2400]]
const revised=[4239584,[...old[1]]]
revised[1][0]++
const patch={l:[],b:[old,revised]}
drurySite(patch)
assert.deepEqual(patch.b,[revised])

const spaces=druryBays(),beds=druryBeds()
assert.equal(spaces.filter(p=>p.use!=='motorcycle').length,350)
assert.equal(spaces.filter(p=>p.use==='mobility').length,9)
assert.equal(spaces.filter(p=>p.use==='motorcycle').length,3)
assert.equal(dropOff.count,5)
const lamps=druryMasts()
assert.equal(lamps.length,15)
assert.equal(lamps.flatMap(m=>m.heads).length,27)
for(const p of lamps){
  assert(p.heads.every(h=>stationLights.includes(h)))
  assert(Math.abs(p.y-groundAt(block(p.x,p.z),p.x,p.z)-.132)<.001)
  for(const h of p.heads){
    assert(Math.abs(h[2]-p.y-p.h)<.001)
    assert(Math.abs(h[0]-p.x-1.026*Math.sin(h[4]))<.001)
    assert(Math.abs(h[1]-p.z-1.026*Math.cos(h[4]))<.001)
  }
}
for(let i=0;i<5;i++){
  const start=dropOff.u+dropOff.pitch*i
  for(const u of [start,start+dropOff.pitch])for(const v of [dropOff.v,dropOff.v+dropOff.depth]){
    const [x,z]=lotPoint(u,v)
    const r=world.roadAt(x,z,9,a=>a.k===21||a.k===12)
    assert(!r||r.d-r.road.half>.085,'drop-off on public lane')
  }
}
const ring=tile.a[34][2],aisles=[...world.segments(X,Z,110)].filter(r=>r.k===21)
const frames=[],paths=[]
let gap=Infinity,edge=Infinity,worstAngle=0
for(const p of spaces){
  const polygon=druryFrame(tile,p),frame=bayFrame(tile,polygon)
  const q={...frame,d:frame.length*.5,w:frame.width*.5}
  for(const o of frames)assert(!overlaps(q,o,-.001),'overlapping stalls '+p.road+'/'+p.index)
  // Project from the mouth of the bay onto the serving lane. The
  // nearer edge of the return bend is not its serving tangent.
  const [ax,az]=lotPoint(p.a+p.tx*p.pitch*.5-3*p.nx,p.b+p.tz*p.pitch*.5-3*p.nz)
  const nearest=aisles.filter(r=>r.id===p.road).map(r=>[nearSegment(ax,az,r.ax,r.az,r.bx,r.bz),r]).sort((a,b)=>a[0]-b[0])[0]
  const road=nearest[1]
  const angle=Math.abs(road.tx*q.tx+road.tz*q.tz)
  if(p.use!=='motorcycle'){
    assert(angle<.05,'skew angle '+p.road+' '+p.index+' '+angle)
    worstAngle=Math.max(worstAngle,angle)
  }
  for(const [u,v] of bayCorners(p)){
    const [x,z]=lotPoint(u,v)
    assert(within(ring,x-tile.x,z-tile.z,.1),'stripe outside hardstand')
    const r=world.roadAt(x,z,11,r=>r.k===21||r.k===17||r.k===12)
    if(r)gap=Math.min(gap,r.d-r.road.half)
    for(const {start,end,a,b} of beds){
      const t=(v-start[1])/(end[1]-start[1])
      if(t<0||t>1)continue
      const h=Math.abs(u-(start[0]+t*(end[0]-start[0])))
      edge=Math.min(edge,h-(a+t*(b-a)))
    }
  }
  frames.push(q)
  paths.push(polygon)
}
console.log({spaces:spaces.length,worstAngle,gap,edge})
assert(gap>.16&&edge>.05)

// Test the real post-retirement surface every quarter metre on all
// seven parking lanes, their north-east road tie-in and shared crossing.
let count=0,grades={}
for(const [id,k,width,,,,,p] of tile.r){
  if(!(id>=1546506147&&id<=1546506158||id===1546506160||id===1049460290||id===1049460306))continue
  if(id===1546506154)continue
  for(let i=2;i<p.length;i+=2){
    const x=tile.x+p[i-2]*.05,z=tile.z+p[i-1]*.05
    const dx=(p[i]-p[i-2])*.05,dz=(p[i+1]-p[i-1])*.05
    const d=Math.hypot(dx,dz),n=Math.ceil(d/.25)
    for(const side of [-.38,0,.38]){
      let previous
      for(let j=0;j<=n;j++){
        const a=x+j*dx/n-side*width*.01*dz/d
        const b=z+j*dz/n+side*width*.01*dx/d
        const [u,v]=inLot(a,b)
        if(u< -16||u>172||v< -48||v>100){previous=undefined;continue}
        const y=world.terrain(a,b)
        if(previous!==undefined)grades[k]=Math.max(grades[k]||0,Math.abs(y-previous)*n/d)
        previous=y
        count++
      }
    }
  }
}
console.log({count,grades})
assert(count>9000&&Object.values(grades).every(n=>n<.079))

const stats={cars:0,pages:0,legacy:0,coarse:0,residual:0,peak:0}
const map=new Map(),byId=new Map(),pages=new Map()
const clashes=[],timing=[]
for(let u=17460;u<=17660;u+=60)for(let v=27780;v<=27920;v+=60){
  const b=block(u,v),far=block(u,v,2),nearby=block(u,v)
  const start=performance.now()
  const list=[...druryParked(b)]
  timing.push(performance.now()-start)
  if(!list.length)continue
  roadsideCars(nearby)
  const old=nearby.cars.map(body)
  stats.legacy+=old.length
  streetParking(b)
  streetParking(far)
  assert.equal(b.cars.length,old.length+list.length)
  assert.equal(far.cars.length,b.cars.length)
  const ctx=common(b)
  stats.pages++
  for(const [i,p] of list.entries()){
    const q=body(b.cars[i+old.length]),r=body(far.cars[i+old.length])
    assert.equal(q.id,r.id)
    assert.equal(q.id,p.id)
    assert(!byId.has(p.id),'duplicate placement')
    const index=frames.findIndex(a=>Math.abs(p.x-a.x)<.38&&Math.abs(p.z-a.z)<.38)
    assert.equal(spaces[index].use,'car')
    if(!inSpace(tile,paths[index],p))clashes.push([index,p.kind,'oversize'])
    const reason=conflict(ctx,q)
    if(reason)clashes.push([index,p.kind,reason,p.x,p.z])
    if(neighbour(map,q))clashes.push([index,p.kind,'car'])
    for(const a of old)assert(!intersects({...a,at:a},{...q,at:q}))
    insert(map,6.6,q)
    byId.set(p.id,index)
    const {residual,peak}=contacts(b,q)
    stats.residual=Math.max(stats.residual,residual)
    stats.peak=Math.max(stats.peak,peak)
    stats.coarse=Math.max(stats.coarse,contacts(far,r,false))
    stats.cars++
    if(mesh)addPages(world,pages,q)
  }
}
console.log(stats,'max selection ms',Math.max(...timing))
const solids={blocks:0,triangles:0,cars:0}
if(mesh){
  for(const page of pages.values())scanPage(world,page,solids)
  const seen=new Set()
  for(const page of pages.values())for(const q of page.list)if(q.skip&&!seen.has(q)){
    clashes.push([byId.get(q.id),q.kind,q.skip,q.x,q.z])
    seen.add(q)
  }
  console.log(solids)
}
if(clashes.length)console.log(clashes)
assert.equal(clashes.length,0)
assert(stats.cars>145&&stats.cars<260)
assert(stats.residual<.037&&stats.coarse<.037&&stats.peak<.093)

// Traverse the two public paths, each transfer strip and the actual
// Flanagan Road crossing. Include the worker's own collision packets.
const eye=1.67,position={x:0,z:0,y:0}
const stream=Object.assign(Object.create(Stream.prototype),{
  world,traffic:{used:false},trains:{},marina:{},mat:{},view:{camera:{position}},
  gardenSteps:{at:()=>-Infinity,rebuild(){}},obstacles:new Map(),groups:new Map(),ready:[],
  reindex:true,stats:{compile:0}
})
const patches=new Set()
const s=stations.get('Drury')[0]
const toGate=(u,v)=>inLot(...groundPoint(s,...gatePosition(druryPark,u,v)))
const exit=parkReaders[2]*.5+parkReaders[3]*.5
const crossing=[[-4.63,2.66],[-14.5,2.02],[-26.39,2.39],
  toGate(11.6,7.19),toGate(1.775,6.03),toGate(1.775,4.22),
  toGate(exit,2.578),toGate(exit,-2.789),toGate(1,-4.841)]
const pathsIn=[
  [[119.42,12.55],[63.9,12.43],[24.78,12.29],[17.35,11.67],[-.17,10.45],[-4.34,7.23],...crossing],
  [[46.7,-2.59],[-2.21,-2.6],...crossing],
  [[-.62,42.55],[-.62,10.56],[-4.34,7.23],...crossing]
]
for(const t of [-.61,-.34,.34,.61]){
  pathsIn.push([[-20.4,2.212+t],[-24.44,2.322+t],[-26.399,2.391+t]])
}
for(const p of spaces)if(p.use==='mobility'&&p.index%2===1){
  const v=p.b-.65
  pathsIn.push([[5.06,v],[-.62,v],[-.62,10.56]])
}
for(const path of pathsIn)for(const q of path){
  const [x,z]=lotPoint(...q)
  for(const i of [-12,0,12])for(const j of [-12,0,12]){
    const a=Math.floor((x+i)/60),b=Math.floor((z+j)/60)
    const key=a*65536+b
    if(patches.has(key))continue
    patches.add(key)
    const d=block(a*60,b*60)
    stationMeshes(d)
    streetscape(d)
    stream.groups.set(key,{solids:d.obstacles})
  }
}
stream.apply()
let probes=0,rise=0,biggest
for(const path of pathsIn)for(const way of [path,[...path].reverse()]){
  const poses=way.map(q=>toVilla(...lotPoint(...q)).slice(0,2))
  let [x,z]=poses[0],height=stream.floor(x,z)+eye
  for(let i=1;i<poses.length;i++){
    const dx=poses[i][0]-x,dz=poses[i][1]-z
    const n=Math.ceil(Math.hypot(dx,dz)/.065)
    for(let j=1;j<=n;j++){
      position.x=x;position.z=z;position.y=height
      const u=x+dx/n,v=z+dz/n,h=height-eye
      const y=stream.floor(u,v,h)
      const loc=way[i-1].map((q,k)=>+(q+j*(way[i][k]-q)/n).toFixed(3))
      const [ax,az]=lotPoint(...loc)
      const here='Drury '+loc+' at '+ax.toFixed(3)+','+az.toFixed(3)+' y '+(y+home.alt).toFixed(3)
      assert(!stream.blocked(u,z,h)&&!stream.blocked(u,v,h),'obstruction '+here)
      const step=Math.abs(y-h)
      if(step>rise){rise=step;biggest=here}
      assert(step<.048,'walking level jump '+step+' '+here)
      const neighbours=map.get(Math.floor(ax/8)*65536+Math.floor(az/8))||[]
      for(const car of neighbours){
        const a=ax-car.x,b=az-car.z
        assert(Math.abs(a*car.tx+b*car.tz)>car.d+.204||Math.abs(a*car.tz-b*car.tx)>car.w+.204,'car '+here)
      }
      probes++
      x=u;z=v;height=y+eye
    }
  }
}
console.log({walks:pathsIn.length*2,probes,rise,biggest})
