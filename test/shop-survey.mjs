// Exercise the walking worker. Walk each frontage both ways and
// approach its actual door.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {streetParking} from '../src/auckland/parking.js'
import {treesIn} from '../src/auckland/forest.js'
import {observedShops,shopSurvey} from '../src/auckland/architecture-shop-survey.js'
import {commercialUse} from '../src/auckland/architecture-retail-use.js'
import {shopEntries} from '../src/auckland/architecture-shop-entries.js'
import {dwelling} from '../src/auckland/architecture-front.js'
import {serviceRole} from '../src/auckland/architecture-service-plan.js'
import {garageRow} from '../src/auckland/architecture-garage-rows.js'
import {toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'

const {world,area}=district(),eye={x:0,z:0}
const app=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:new GardenSteps(),view:{camera:{position:eye}},ready:[],stats:{compile:0}
})
let buildings=0,covered=0,doors=0,probes=0,worst=0
function check(points,id){
  let prior
  for(const [x,z]of points){
    const [u,v]=toVilla(x,z),floor=app.floor(u,v,prior)
    if(prior!=null){
      assert(!app.blocked(u,v,prior),'Blocked '+[id,x,z])
      worst=Math.max(worst,Math.abs(floor-prior))
      probes++
    }
    eye.x=u;eye.z=v;prior=floor
  }
}

for(const q of observedShops()){
  const [x,z]=q.use[3],id=q.id
  area(x,z,220)
  const m=[...world.houses(x,z,60)].find(m=>m.id===id),r=m.r
  assert.equal(shopSurvey(r),q)
  assert.equal(commercialUse(r),q.use)
  assert(!dwelling(r)&&!serviceRole(id)&&!garageRow(r))
  for(const change of [{2:r[2]+1},{3:r[3]+1},{4:r[4]+1},{6:4},{7:5},{8:6},{9:'Rebuilt'},
    {10:[[1]]},{11:[[2]]},{13:[1]},{14:[2]},{1:[r[1][0]+1,...r[1].slice(1)]}]){
    const changed=Object.assign(r.slice(),change)
    assert(!shopSurvey(changed)&&!commercialUse(changed),'Stale role at '+id)
  }
  const all=shopEntries(world,m)
  assert.equal(all.length,1)
  const {e,index,shift,units}=all[0]
  assert.equal(index,q.edge)
  assert.equal(units.length,q.use.length-3)
  assert(Math.abs(shift-q.inset)<.002)
  // Isolate this owner to check for a real glazed doorway and the
  // absence of an unverified tenant name.
  const tile=new District(world,m.x-.003,m.z-.003,.006,0,1)
  homes(tile)
  const mesh=tile.finish()
  assert(mesh.parts.some(p=>p.id==='urbanGlass'&&p.i.length>=6),id)
  assert(!mesh.labels.length)
  assert.equal(!!mesh.canopyLights?.length,!!q.depth)
  if(q.depth)covered++
  buildings++

  const at=(t,d)=>[e.cx+e.nz*t+e.nx*d,e.cz-e.nx*t+e.nz*d]
  const courses=[]
  for(const {door}of units){
    const line=[]
    for(let d=1.44;d>.41;d-=.1)line.push([door.x+e.nx*d,door.z+e.nz*d])
    courses.push(line)
    doors++
  }
  const line=[]
  for(let t=.47;t<e.w-.47;t+=.12)line.push(at(t-.5*e.w,Math.max(q.depth*.5,.97)))
  courses.push(line,line.slice().reverse())
  app.groups.clear()
  for(const course of courses)for(const [u,v]of course){
    const i=Math.floor(u/60),j=Math.floor(v/60),key=i+'_'+j
    if(app.groups.has(key))continue
    const b=new District(world,i*60,j*60,60,0,1)
    for(const build of [homes,streetscape,streetParking])build(b)
    treesIn(b,true)
    app.groups.set(key,{solids:b.obstacles,gardenSteps:b.gardenSteps})
  }
  app.reindex=true
  app.apply(1)
  for(const course of courses)check(course,id)
}
assert(buildings>=17&&doors>=19&&covered>=10)
assert(worst<.21)
console.log({buildings,doors,covered,probes,worst})
