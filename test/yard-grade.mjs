// Replay every change in the two near tiers. Keep existing approaches,
// registered openings, and the original layout if either plan changes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {yardGradeCheck} from './yard-grade-clearance.mjs'
import {frontage} from '../src/auckland/architecture-front.js'
import {yardStamp,yardOpening} from '../src/auckland/architecture-yard-opening.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {measuredSides} from '../src/auckland/architecture-street-cladding.js'
import {hasEntry} from '../src/auckland/architecture-entrances.js'
import {homes} from '../src/auckland/homes.js'
import {serviceRole} from '../src/auckland/architecture-service-plan.js'
import {edges,corners} from '../src/auckland/roofs.js'
import {clearShutter,closedBay} from '../scripts/auckland/driveway-shutter.mjs'
import doors from '../src/auckland/architecture-yard-doors.js'
import storage from '../src/auckland/architecture-storage-data.js'
import grades from '../src/auckland/architecture-yard-grade-data.js'

const {world,get}=district()
const index=JSON.parse(readFileSync(new URL('./yard-grade-pages.json',import.meta.url)))
const stats={slope:0,wall:0,double:0,paired:0}
const seen=new Set()
function surroundings(b){
  const runs=list=>list.map(p=>[p.ax,p.az,p.bx,p.bz,p.half,p.drive])
  return [runs(accessPaths(b,15)),runs(boundaryRuns(b,15))]
}
for(const [key,ids]of Object.entries(index)){
  assert.notEqual(key,'-7_-7')
  const active=new Map(ids.map(id=>[id,grades.get(id)]))
  for(const id of ids){
    assert(!seen.has(id)&&!doors.has(id)&&!storage.has(id))
    assert(grades.delete(id))
    seen.add(id)
  }
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const houses=()=>world.houses(s.x+600,s.z+600,600)
  const previous=new Map()
  for(const m of houses()){
    if(!active.has(m.id))continue
    const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
    const f=frontage(b,m),q=frontagePlan(b,m)
    assert(m.id>0&&m.r[6]===9&&!hasEntry(m)&&!measuredSides(m)&&!serviceRole(m.id))
    assert(f.garage&&!f.shutters&&!f.service&&!f.approach&&!q?.drive&&!q?.foot&&!q?.observed)
    assert.equal(yardStamp(m,f),active.get(m.id)[0])
    if(f.garage.w>4)stats.double++
    previous.set(m.id,[f,surroundings(b)])
    for(const v of [b,new District(world,m.x-.01,m.z-.01,.02,1,1)]){
      homes(v)
      const packet=v.finish()
      assert(clearShutter(packet,m,f.garage),'Missing prior shutter '+m.id)
      assert(packet.gardenSteps?.some(q=>q.lip))
    }
  }
  assert.equal(previous.size,ids.length)
  for(const [id,record]of active)grades.set(id,record)
  world.tiles.set(key,{...s,houses:undefined,houseMasks:undefined,lots:undefined})
  for(const m of houses()){
    const {id}=m
    if(!active.has(id))continue
    const [old,prior]=previous.get(id),record=grades.get(id)
    const [,kind,neighbour,stamp,wall]=record
    const failure=yardGradeCheck(world,m,old.garage,record)
    assert(!failure,id+' '+failure)
    const b=new District(world,m.x-.01,m.z-.01,.02,0,1),f=frontage(b,m)
    assert.deepEqual(surroundings(b),prior)
    assert(f.service&&!f.garage&&!f.approach)
    assert.equal(f.service.w,kind===-3?1.556:.92)
    if(f.service.paired)stats.paired++
    const lines=edges(corners(m.r[1],m.s))
    if(neighbour){
      assert.equal(f.front.cx,old.front.cx)
      assert.equal(f.front.cz,old.front.cz)
      stats.wall++
    }else{
      assert.equal(f.front.cx,lines[wall].cx)
      assert.equal(f.front.cz,lines[wall].cz)
      assert(Math.abs(stamp)===1)
      for(const v of [b,new District(world,m.x-.01,m.z-.01,.02,1,1)]){
        homes(v)
        assert(closedBay(v.finish(),m,old.garage),'Open old wall '+id)
      }
      stats.slope++
    }
    const altered={...old,garage:{...old.garage,t:old.garage.t+.07}}
    yardOpening(world,m,altered,lines)
    assert.equal(altered.garage?.t,old.garage.t+.07)
    const stale={...old}
    grades.set(id,[record[0],kind,neighbour,neighbour?stamp+1:-stamp,wall])
    yardOpening(world,m,stale,lines)
    assert.equal(stale.garage,old.garage)
    grades.set(id,record)
  }
}
assert.equal(seen.size,grades.size)
assert(stats.slope&&stats.wall)
console.log({registered:seen.size,pages:Object.keys(index).length,...stats})
