// Check the full block, the observed entry apron, public path and
// neighbouring recorded driveway with walking collisions enabled.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {streetParking} from '../src/auckland/parking.js'
import {treesIn} from '../src/auckland/forest.js'
import {toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {frontagePlan,forecourts} from '../src/auckland/streetscape-access.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {displayCourt,displayLip} from '../src/auckland/streetscape-display-court.js'
import {footwayOffset,vergeLanes} from '../src/auckland/streetscape-verge.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {onPad} from '../scripts/auckland/shop_sites.mjs'

const id=4075724,road=28462419
const {world,area}=district()
area(16840,4459,320)
const block=new District(world,16872,4424,24,0,1)
const m=[...world.houses(16880,4429,4)].find(m=>m.id===id)
const row=displayCourt(m.r)
assert(row&&!row.stalls.length)
assert(!frontagePlan(block,m))
assert(!boundaryRuns(block,0).length)
for(const change of [{1:[m.r[1][0]+1,...m.r[1].slice(1)]},{2:m.r[2]+1},{6:4},{9:'Other use'}]){
  assert(!displayCourt(Object.assign(m.r.slice(),change)))
}
const neighbour=[...world.houses(16799,4482,5)].find(q=>q.id===4075720)
const other=frontagePlan(block,neighbour)
assert(other.lot.guide.trace&&other.lot.guide.apron)
assert(Math.hypot(other.drive.bx-16817.57,other.drive.bz-4489.24)<.01)
const pads=[...forecourts(world,16884,4435,9)]
const at=(u,d)=>[16876+.81175582*u+.58399699*d,4439-.58399699*u+.81175582*d]
let samples=0
for(let u=.1;u<17.05;u+=.14)for(let d=.02;d<4.95;d+=.15){
  const [x,z]=at(u,d)
  const pad=pads.findLast(p=>onPad(p,x,z))
  assert(pad,'Unpaved frontage '+[u,d])
  if(d<2.94&&u>=3.4&&u<=15.35)assert(pad.sealed)
  samples++
}
for(const level of [0,1,2]){
  const trial=new District(world,16860,4380,60,level,1)
  displayLip(trial)
  const mesh=trial.finish()
  assert.equal(!mesh.parts.length,level===2)
  assert(mesh.parts.every(p=>p.p.every(Number.isFinite)))
  assert(!mesh.solids.length)
}

const lanes=[]
assert.equal(footwayOffset({k:5,id:road},-1),1.02)
assert.equal(footwayOffset({k:5,id:road},1),2.23)
for(const r of world.segments(16840,4459,180)){
  if(r.id!==road||!world.at((r.ax+r.bx)*.5,(r.az+r.bz)*.5).r.includes(r.r))continue
  for(const l of vergeLanes(r))if((l.ax-r.ax)*r.tz-(l.az-r.az)*r.tx<0)lanes.push(l)
}
const courses=[]
let metres=0,crossfall=0
for(const {ax,az,bx,bz,half} of lanes){
  const len=Math.hypot(bx-ax,bz-az),n=Math.ceil(len/.16)
  const line=[]
  for(let j=0;j<=n;j++){
    const x=ax+(bx-ax)*j/n,z=az+(bz-az)*j/n
    assert(!trunkInPath(x,z,x,z,half-.03,world))
    const dx=(bz-az)*.68/len,dz=(ax-bx)*.68/len
    const tilt=Math.abs(world.terrain(x+dx,z+dz)-world.terrain(x-dx,z-dz))/1.36
    crossfall=Math.max(crossfall,tilt)
    line.push([x,z])
  }
  metres+=len
  courses.push(line)
}
assert.equal(lanes.length,5)
assert(metres>160&&metres<162&&crossfall<.175)
for(const t of [7.27,11.8]){
  const line=[]
  for(let d=4.16;d>.28;d-=.055)line.push(at(t,d))
  courses.push(line)
}

const eye={x:0,z:0}
const app=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:new GardenSteps(),view:{camera:{position:eye}},ready:[],stats:{compile:0}
})
for(const line of courses)for(const [x,z]of line){
  const i=Math.floor(x/60),j=Math.floor(z/60),key=i+'_'+j
  if(app.groups.has(key))continue
  const b=new District(world,i*60,j*60,60,0,1)
  for(const build of [homes,streetscape,streetParking])build(b)
  treesIn(b,true)
  app.groups.set(key,{solids:b.obstacles,gardenSteps:b.gardenSteps})
}
app.reindex=true
app.apply(1)
let worst=0,steps=0
for(const line of courses)for(const pass of [line,line.slice().reverse()]){
  let last
  for(const [x,z] of pass){
    const [u,v]=toVilla(x,z),floor=app.floor(u,v,last)
    if(last!=null){
      assert(!app.blocked(u,v,last),'Blocked '+[x,z])
      worst=Math.max(worst,Math.abs(last-floor))
      steps++
    }
    eye.x=u;eye.z=v;last=floor
  }
}
assert(worst<.215&&steps>=2290)
console.log('Display court',{metres,samples,steps,worst,crossfall})
