// node test/airport.mjs. Use real survey cells, worker geometry and walk
// heights. No browser, server or network required.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {home,toVilla,toRegion} from '../src/auckland/archive.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {airportPoint,localAirport,intBays,domBays,hubColumns,roofs,terminalIDs,
  hubID,newPierID,novotelID,pullmanID} from '../src/auckland/airport-plan.js'
import {airportFloor,airportBlocked} from '../src/auckland/airport-walk.js'
import {transferRoute,bridgeU,bridgeLevel,hubCrossings,crossingU} from '../src/auckland/airport-access.js'
import {aircraft} from '../src/auckland/airport-aircraft.js'
import {airportObjects,airportBuilding} from '../src/auckland/airport-build.js'
import {airportPaint,airportPath} from '../src/auckland/airport-paint.js'
import {nearAirportFloor} from '../src/auckland/airport-reflect.js'
import {airportVolumes} from '../src/auckland/airport-grid.js'
import {hubLighting} from '../src/auckland/airport-fixtures.js'
import {daylightStrips} from '../src/auckland/airport-irradiance.js'

const {area,world}=district()
area(2930,16518,1970)
const bays=[...intBays,...domBays]
const terrain=new District(world,2520,16200,60,0,1)
const solids=[],materials=new Set(),cells=new Map()
const finite=vs=>vs.every(Number.isFinite)
function owner(x,z){
  const i=Math.floor(x/60)*60,j=Math.floor(z/60)*60
  const id=i+'_'+j
  if(!cells.has(id))cells.set(id,{i,j,buildings:[]})
  return cells.get(id)
}
const ids=new Set([...terminalIDs,novotelID,pullmanID])
for(const m of world.houses(3011,16513,830,true)){
  if(ids.delete(m.id))owner(m.x,m.z).buildings.push(m)
}
assert.equal(ids.size,0,'Missing terminal survey record')
for(const b of bays)owner(...airportPoint(...b.at(b.length*.5,1.6)))
for(const {x,z} of aircraft)owner(x,z)
for(const [u,v,x,z]of roofs)owner(...airportPoint((u+x)*.5,(v+z)*.5))
for(const p of hubColumns)owner(...airportPoint(...p))
function sample(line,fn){
  for(let i=1;i<line.length;i++){
    const [u,v]=line[i-1],[x,z]=line[i]
    const n=Math.ceil(3*Math.hypot(x-u,z-v))
    for(let j=0;j<=n;j++)fn(u+(x-u)*j/n,v+(z-v)*j/n)
  }
}
// Include adjacent cells since obstacles and whole canopies can straddle
// the ownership boundary.
sample(transferRoute,(u,v)=>{
  for(const a of [-12,12])for(const b of [-12,12])owner(...airportPoint(u+a,v+b))
})
let triangles=0
for(const level of [0,1,2])for(const {i,j,buildings}of cells.values()){
  const b=new District(world,i,j,60,level,1)
  for(const m of buildings)assert(airportBuilding(b,m))
  airportObjects(b)
  const data=b.finish()
  for(const p of data.parts){
    assert(finite(p.p)&&finite(p.u)&&finite(p.n),p.id)
    assert(p.i.every(index=>3*index<p.p.length),p.id)
    materials.add(p.id)
    triangles+=p.i.length/3
  }
  if(level===0)for(const [x,z,w,d,a] of data.solids){
    assert(finite([x,z,w,d,a]))
    solids.push([x,z,w,d,Math.cos(a),Math.sin(a)])
  }
}
for(const m of ['airportFloor','airportWalk','airportInside','airportPane','airportScreen'])
  assert(materials.has(m),m)

let samples=0
function clear(u,v,prior){
  const [x,z]=airportPoint(u,v)
  const r=.22,at=()=>JSON.stringify([u,v])
  assert(!airportBlocked(x,z,r),`Terminal collision at ${at()}`)
  const hit=world.blocked(x,z,r,m=>!insideArcade(m,x,z,r,world))
  assert(!hit,`Survey obstruction at ${at()}`)
  for(const [a,b,w,d,c,s] of solids){
    if(Math.abs(x-a)>w+d+1||Math.abs(z-b)>w+d+1)continue
    if(Math.abs((x-a)*c-(z-b)*s)<w+r&&Math.abs((x-a)*s+(z-b)*c)<d+r)
      assert.fail(`Furniture at ${localAirport(a,b)} obstructs ${at()}`)
  }
  samples++
  return airportFloor(x,z,prior)??groundAt(terrain,x,z)+.132
}
sample(transferRoute,clear)
for(const [u,v,x,z]of roofs)sample([[u,v],[x,z]],clear)
for(const site of hubCrossings)sample([[crossingU(site,19.207),19.207],[site.u,site.v]],clear)
sample([[-60.1,61.1],intBays[5].at(intBays[5].length*.5,4.8)],clear)
sample([[554.84,433.0571],domBays[11].at(10,4.8)],clear)
for(const b of bays){
  const mid=b.length*.5
  const [x,z]=airportPoint(...b.at(mid,4))
  const [a,d]=toVilla(x,z)
  assert(nearAirportFloor(a,b.level+1.67-home.alt,d,toRegion))
  assert.equal(airportFloor(x,z),b.level)
  for(const h of [5.19,6.366,7.412]){
    for(let t=.36;t<b.length-.36;t+=.186)clear(...b.at(t,h))
  }
  if(!b.door){
    assert(airportBlocked(...airportPoint(...b.at(mid,0))),b.name)
    continue
  }
  let last
  for(let h=-6.3;h<=b.depth-2.4;h+=.124){
    const height=clear(...b.at(mid,h),last)
    if(last!=null)assert(Math.abs(last-height)<.12,`Step at ${b.name} Door ${b.door}`)
    last=height
  }
}
for(const dir of [-1,1]){
  let last
  for(let i=0;i<=480;i++){
    const v=dir===1?389+i*.1:437-i*.1
    const height=clear(bridgeU,v,last)
    if(last!=null)assert(Math.abs(last-height)<.19,`Bridge step at ${v}`)
    if(v===410)assert.equal(height,bridgeLevel)
    last=height
  }
}
assert.equal(airportFloor(...airportPoint(bridgeU,410),5.55),null,'Street below bridge')

function marks(draw,u,v){
  let count=0
  const g=new Proxy({},{get(target,key){return(...args)=>{
    assert(finite(args.flat()),key)
    if(key==='stroke'||key==='fill'||key==='fillRect')count++
  }}})
  const [cx,cz]=airportPoint(u,v)
  draw(g,{cx,cz,size:120})
  return count
}
for(const p of [[0,0],[572,460],[-224,330],[-1755,901],[1721,900],[1,912]])
  assert(marks(airportPaint,...p)>0)
for(const p of transferRoute)assert(marks(airportPath,...p)>0)
for(const draw of [airportPath,airportPaint])assert.equal(marks(draw,9000,9000),0)
for(const id of terminalIDs)if(id!==newPierID){
  for(const {path,bottom,top} of airportVolumes(id)){
    assert(top>bottom&&path.length>=6&&finite(path))
  }
}
assert(airportVolumes(hubID).some(box=>box.bottom>11&&box.top>26),'Raised parking deck')

// The enclosed fitting must leave both sky and sun visibility bytes
// untouched, skip remote grids and give way to deferred strips at night.
const lamp=hubLighting.fixtures[65],n=28,h=16
const grid={x0:lamp.x-n*.5,z0:lamp.z-n*.5,y0:1,step:1}
const remote={...grid,x0:-5000,z0:-5000}
const region={terrain:()=>5.7}
const field=new Uint8Array(n*n*h*16)
for(let k=3;k<field.length;k+=4)field[k]=k%251
const before=field.slice()
daylightStrips(region,field,{n,h},grid,grid,.851)
daylightStrips({},field,{n,h},remote,remote,0)
assert.deepEqual(field,before)
daylightStrips(region,field,{n,h},grid,remote,0)
for(let k=3;k<field.length;k+=4)assert.equal(field[k],before[k])
assert(field[(n*n*5+n*n*.5+n*.5)*4+1]>0)
assert.deepEqual(field.subarray(field.length*.5),before.subarray(field.length*.5))
console.log({airportDoors:bays.filter(b=>b.door).length,samples,cells:cells.size,triangles})
