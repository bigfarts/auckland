// Exercise the live archive, measured terrain and both detailed worker
// meshes. Pass --all to verify every record across all survey pages.
import assert from 'node:assert/strict'
import {clearShutter} from '../scripts/auckland/driveway-shutter.mjs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {laneStamp,structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {hasEntry} from '../src/auckland/architecture-entrances.js'
import {directApron} from '../src/auckland/architecture-garage-grade.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {edges,corners} from '../src/auckland/roofs.js'
import {nearSegment} from '../src/auckland/world.js'
import garageSides from '../src/auckland/architecture-garage-data.js'
import bays from '../src/auckland/architecture-driveway-data.js'

const {world,get,keys,sheet}=district(),all=process.argv.includes('--all')
const seen=new Set(),counts={sameWall:0,wings:0,outbuildings:0,walks:0,slabs:0}
const batch=(m,level=0)=>new District(world,m.x-.01,m.z-.01,.02,level,1)
function test(m){
  const id=m.id,record=bays.get(id)
  const [stamp,way,lane,,index,station,width,walk]=record
  assert.equal(structureStamp(m.r),stamp)
  assert(!hasEntry(m)&&!garageSides.has(id))
  assert(!seen.has(id))
  seen.add(id)
  let prior
  try{
    bays.delete(id)
    prior=frontage(batch(m),m)
    assert(prior.garage&&!prior.units&&!prior.wing&&!prior.court)
    // A new footprint or a moved or reclassified way must win, even
    // when the imported evidence still has a row for this identifier.
    for(const k of [0,1,2]){
      const stale=record.slice()
      stale[k]++
      bays.set(id,stale)
      const backup=frontage(batch(m),m)
      assert.deepEqual(backup.garage,prior.garage)
      assert.deepEqual(backup.door,prior.door)
    }
  }finally{bays.set(id,record)}

  for(const level of [0,1]){
    const b=batch(m,level)
    homes(b)
    const f=frontage(b,m),g=f.garage||f.wing?.garage
    assert(g&&!f.units&&!f.court&&!(f.garage&&f.wing))
    assert.equal(Math.round(g.t*100),station)
    assert.equal(Math.round(g.w*100),width)
    assert(Math.hypot(g.x-prior.garage.x,g.z-prior.garage.z)>.615)
    const e=f.wing?.front||f.front
    assert(e.w*.5-Math.abs(g.t)-g.w*.5>.217)
    const end=edges(corners(m.r[1],m.s))[index]
    assert(e.x===end.x&&e.z===end.z)
    // The full central car-width strip, not only its centre point,
    // has to meet this exact mapped lane at the physical toe.
    const slabs=(b.gardenSteps||[]).filter(s=>s.lip)
    assert.equal(slabs.length,1,'Unexpected roller apron at '+id)
    const [s]=slabs
    assert(Math.hypot(s.x+.214*g.nx-g.x,s.z+.214*g.nz-g.z)<.002)
    assert(Math.abs(s.tx-g.nx)+Math.abs(s.tz-g.nz)<.001)
    const toe=s.steps[0]-.214
    assert(toe>1.08&&s.lip.every(y=>Math.abs(y)<=.446))
    assert(clearShutter(b.finish(),m,g),'Low lintel or covered shutter at '+id)
    counts.slabs++
    const follows=a=>a.id===way&&a.k===21&&laneStamp(a.r)===lane
    for(const side of [-.86,0,.86]){
      const x=g.x+toe*g.nx+side*g.nz,z=g.z+toe*g.nz-side*g.nx
      assert(world.roadAt(x,z,0,follows),'Unpaved gate at '+id)
    }
    const q=frontagePlan(b,m)
    assert(!q?.drive||q.drive.joined,'Extra vehicle crossing at '+id)
    if(!q&&f.garage&&f.near)assert(!directApron(world,m,g,f.near.road))
    if(prior.door){
      const steps=stepPlan(world,m,f)
      assert(f.door&&steps&&steps.room>=1.99)
      if(walk==null){
        assert.deepEqual([f.door.x,f.door.z],[prior.door.x,prior.door.z])
      }else{
        assert(!steps.turn&&q?.foot)
        const d=f.door,u=steps.depth+steps.count*steps.run
        const {ax,az,bx,bz,half}=q.foot
        assert.equal(Math.round(100*d.t),walk)
        assert(nearSegment(d.x+u*d.nx,d.z+u*d.nz,ax,az,bx,bz)<=half*half)
        assert(Math.abs(g.t-d.t)>g.w*.5+.94)
        if(!level)counts.walks++
      }
    }
    if(!level)counts[m.r[6]===9?'outbuildings':f.wing?'wings':'sameWall']++
  }
}

const samples=['19_3','-8_-10','3_5','-7_5','1_-4','-8_-3','-1_-6','-10_-7']
for(const key of all?keys:samples){
  const s=get(key)
  if(!s?.b.some(r=>bays.has(r[0])))continue
  sheet(key)
  for(const m of world.houses(s.x+600,s.z+600,755)){
    if(m.s.x===s.x&&m.s.z===s.z&&bays.has(m.id))test(m)
  }
}
assert(seen.size>=6&&counts.walks&&counts.wings)
if(all)assert.equal(seen.size,bays.size)
console.log({registered:bays.size,tested:seen.size,...counts})
