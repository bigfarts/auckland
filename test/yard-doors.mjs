// Verify every corrected opening at near and block resolution.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {checkYard} from './yard-clearance.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {yardOpening,yardStamp} from '../src/auckland/architecture-yard-opening.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {serviceRole} from '../src/auckland/architecture-service-plan.js'
import {hasEntry} from '../src/auckland/architecture-entrances.js'
import {edges,corners} from '../src/auckland/roofs.js'
import doors from '../src/auckland/architecture-yard-doors.js'

const {world,get}=district()
const index=JSON.parse(readFileSync(new URL('./yard-pages.json',import.meta.url),'utf8'))
const stats={turn:0,grass:0,blocked:0,drives:0,lanes:0}
const seen=new Set()
for(const [key,ids]of Object.entries(index)){
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const homes=()=>world.houses(s.x+600,s.z+600,600)
  const active=new Map(ids.map(id=>[id,doors.get(id)]))
  for(const id of ids)assert(doors.delete(id))
  const b=new District(world,s.x,s.z,1200,0,1)
  const original=new Map()
  for(const m of homes()){
    const record=active.get(m.id)
    if(!record)continue
    const f=frontage(b,m),q=frontagePlan(b,m)
    assert(m.id>0&&m.r[6]===9&&!serviceRole(m.id)&&!hasEntry(m),m.id)
    assert(f.garage&&!f.door&&!f.service&&!f.wing&&!q?.foot&&!q?.observed,m.id)
    assert.equal(yardStamp(m,f),record[0])
    original.set(m.id,f)
    if(q?.drive)stats.drives++
  }
  for(const [id,record]of active)doors.set(id,record)
  world.tiles.set(key,{...s,houses:undefined,houseMasks:undefined,lots:undefined})
  for(const m of homes()){
    const id=m.id,prior=original.get(id)
    if(!prior)continue
    const record=active.get(id),index=record[1]
    assert(!seen.has(id))
    seen.add(id)
    const fail=checkYard(world,m,prior.garage,index)
    assert(!fail,id+' '+fail)
    if(index>=0)stats.turn++
    else if(index===-2)stats.blocked++
    else stats.grass++
    // Never override a revised footprint, opening or mapped lane.
    const altered={...prior,garage:{...prior.garage,w:prior.garage.w+.09}}
    const lines=edges(corners(m.r[1],m.s))
    yardOpening(world,m,altered,lines)
    assert.equal(altered.garage.w,prior.garage.w+.09)
    if(record.length>2){
      const stale={...prior}
      doors.set(id,[record[0],index,record[2],record[3]+1])
      yardOpening(world,m,stale,lines)
      assert.equal(stale.garage,prior.garage)
      doors.set(id,record)
      stats.lanes++
    }
  }
}
assert.equal(seen.size,doors.size)
assert(stats.turn>60&&stats.grass>40&&stats.blocked>80&&stats.lanes>0)
console.log({sites:seen.size,pages:Object.keys(index).length,...stats})
