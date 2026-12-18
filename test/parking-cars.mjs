// Test the emitted instances against live district geometry. --all covers
// every occupied space. --mesh also regenerates all relevant worker meshes.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import occupancy from '../src/auckland/parking-occupancy.js'
import {parkingSurface} from '../src/auckland/parking-surface.js'
import {bayPose} from '../src/auckland/parking-bay.js'
import {bayCheck,occupiedSpaces,parkingCars} from '../src/auckland/parking-cars.js'
import {roadsideCars,streetParking} from '../src/auckland/parking.js'
import {intersects,lengthOf} from '../src/auckland/fleet.js'
import chassis from '../src/auckland/chassis.json' with {type:'json'}
import {groundAt} from '../src/auckland/streetscape-height.js'
import {body,common,conflict,inSpace} from '../scripts/auckland/parking_rules.mjs'
import {addPages,insert,neighbour,scanPage} from '../scripts/auckland/parking_collision.mjs'

const full=process.argv.includes('--all'),mesh=process.argv.includes('--mesh')
const {world,sheet}=district()
const tests=['9_12','-3_-12','0_-1','1_-1','2_3']
const keys=full?Object.keys(occupancy):tests
const stats={sheets:0,cars:0,pages:0,tires:0,grade:0,residual:0,coarse:0,stems:0,wells:0,
  paths:0,loads:0,buildings:0,legacy:0}
const solids={blocks:0,triangles:0,cars:0}
const kinds=Array(7).fill(0),ids=new Set(),map=new Map(),timing=[]
const vehicle=q=>({...q,at:q})
function support(b,q){
  // Repeat the renderer's normalized frame. The wheelbase and track
  // scale together, and the second orthogonal cross corrects side pitch.
  const model=chassis[q.kind],scale=lengthOf(q.id,q.kind)/model.length
  const z=1/Math.hypot(1,q.slope),p=q.bank*q.slope*z*z
  const c=1/Math.sqrt(1+q.bank*q.bank-p*q.bank*q.slope)
  let residual=0
  for(const sign of [-1,1])for(const axle of model.axles){
    const u=sign*model.track*c*scale,t=axle*z*scale-u*p
    const x=q.x+u*q.tz+t*q.tx,v=q.z-u*q.tx+t*q.tz
    const y=q.y+u*q.bank+t*q.slope
    const height=groundAt(b,x,v)+.132
    residual=Math.max(residual,Math.abs(height-y))
    stats.tires++
  }
  return residual
}
for(const key of keys){
  const b=sheet(key),s=world.at(b.cx,b.cz)
  assert(occupancy[key],'missing '+key)
  stats.sheets++
  const [crc,payload]=occupancy[key],bytes=Buffer.from(payload,'base64')
  const {areas}=parkingSurface(s),expected=new Map(),sectors=new Map(),pages=new Map()
  let hash=0,index=-1
  for(let i=0;i<bytes.length;){
    let bit=1,n
    do{n=bytes[i++];index+=(n&127)*bit;bit*=128}while(n&128)
    assert.equal(areas[index],2,'stale grade at '+key+' '+index)
    let code=bytes[i++]
    if(!code)code=bytes[i++]|((bytes[i++]-128)<<8)
    const p=s.a[index][2],pose=bayPose(s,p,code)
    hash=bayCheck(hash,p)
    assert(!expected.has(pose.id))
    assert(inSpace(s,p,pose))
    expected.set(pose.id,pose)
  }
  assert.equal(hash,crc)
  for(const p of occupiedSpaces(b)){
    assert.deepEqual(p,expected.get(p.id))
    expected.delete(p.id)
    const x=Math.floor(p.x/60)*60,z=Math.floor(p.z/60)*60,id=x*65536+z
    if(!sectors.has(id))sectors.set(id,new District(world,x,z,60,0,1))
  }
  assert(!expected.size)
  for(const block of sectors.values()){
    const t=performance.now()
    parkingCars(block)
    timing.push(performance.now()-t)
    const coarse=new District(world,block.ox,block.oz,60,2,1)
    parkingCars(coarse)
    const ctx=common(block)
    stats.pages++
    stats.stems+=ctx.trees.length
    stats.wells+=ctx.beds.length
    stats.paths+=ctx.paths.length+ctx.walks.length
    stats.loads+=ctx.loads.length
    stats.buildings+=ctx.buildings.length
    assert.equal(block.cars.length,coarse.cars.length)
    const reference=new District(world,block.ox,block.oz,60,0,1)
    roadsideCars(reference)
    const old=reference.cars.map(body)
    stats.legacy+=old.length
    reference.cars=[]
    streetParking(reference)
    assert.equal(reference.cars.length,block.cars.length+old.length)
    assert.deepEqual(reference.cars.slice(old.length),block.cars)
    for(const [i,car] of block.cars.entries()){
      assert(car.every(Number.isFinite))
      const q=body(car),r=body(coarse.cars[i])
      assert.equal(q.id,r.id)
      assert(!ids.has(q.id))
      assert(!conflict(ctx,q),'conflict '+conflict(ctx,q)+' '+key+' '+q.id)
      assert(!neighbour(map,q),'overlapping cars at '+key+' '+q.id)
      for(const p of old)assert(!intersects(vehicle(p),vehicle(q)))
      ids.add(q.id)
      kinds[q.kind]++
      stats.cars++
      stats.grade=Math.max(stats.grade,Math.abs(q.y-r.y))
      stats.residual=Math.max(stats.residual,support(block,q))
      stats.coarse=Math.max(stats.coarse,support(coarse,r))
      insert(map,6.6,q)
      if(mesh)addPages(world,pages,q)
    }
  }
  if(mesh)for(const page of pages.values()){
    scanPage(world,page,solids)
    for(const q of page.list)assert(!q.skip,'clash '+q.skip+' '+q.x+' '+q.z)
  }
}
timing.sort((a,b)=>a-b)
console.log(stats,kinds,'ms/block',timing[Math.floor(timing.length*.5)],timing[Math.floor(timing.length*.95)])
if(mesh)console.log(solids)
assert(stats.cars>(full?4500:1350))
assert(kinds.every(n=>n>0))
assert(stats.residual<.039&&stats.coarse<.039&&stats.grade<=.091)
