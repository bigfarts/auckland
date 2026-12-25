// node test/storage-doors.mjs [--all]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {storageCheck} from './storage-clearance.mjs'
import {frontage} from '../src/auckland/architecture-front.js'
import {yardStamp,yardOpening,laneOverlap} from '../src/auckland/architecture-yard-opening.js'
import {laneLinks} from '../src/auckland/architecture-lane-aprons.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {measuredSides} from '../src/auckland/architecture-street-cladding.js'
import {hasEntry} from '../src/auckland/architecture-entrances.js'
import {serviceRole} from '../src/auckland/architecture-service-plan.js'
import {edges,corners} from '../src/auckland/roofs.js'
import doors from '../src/auckland/architecture-yard-doors.js'
import storage from '../src/auckland/architecture-storage-data.js'

const {world,get}=district()
const index=JSON.parse(readFileSync(new URL('./storage-pages.json',import.meta.url),'utf8'))
const all=process.argv.includes('--all'),seen=new Set()
const stats={pages:0,paired:0,single:0,lanes:0}
let page=0
for(const [key,ids]of Object.entries(index)){
  assert.notEqual(key,'-7_-7')
  const active=new Map(ids.map(id=>[id,storage.get(id)]))
  for(const [id,record]of active){
    assert(!seen.has(id)&&!doors.has(id)&&record)
    seen.add(id)
  }
  if(!all&&page++%13&&!ids.some(id=>active.get(id)[1]>=0))continue
  stats.pages++
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const houses=()=>world.houses(s.x+600,s.z+600,600)
  for(const id of ids)storage.delete(id)
  const b=new District(world,s.x,s.z,1200,0,1)
  const prior=new Map()
  for(const m of houses()){
    if(!active.has(m.id))continue
    const f=frontage(b,m),q=frontagePlan(b,m)
    assert(m.id>0&&m.r[6]===9&&!hasEntry(m)&&!measuredSides(m)&&!serviceRole(m.id))
    assert(f.garage&&!f.shutters&&!f.service&&!f.approach)
    assert(!q?.foot&&!q?.drive&&!q?.observed&&!laneLinks(b,m))
    assert.equal(yardStamp(m,f),active.get(m.id)[0])
    prior.set(m.id,f)
  }
  assert.equal(prior.size,ids.length)
  for(const [id,record]of active)storage.set(id,record)
  world.tiles.set(key,{...s,houses:undefined,houseMasks:undefined,lots:undefined})
  for(const m of houses()){
    const {id}=m,original=prior.get(id)
    if(!original)continue
    const record=active.get(id),[,code,way,stamp]=record
    const error=storageCheck(world,m,original.garage,record)
    assert(!error,id+' '+error)
    const v=new District(world,m.x-.01,m.z-.01,.02,0,1)
    const f=frontage(v,m)
    if(code<0){
      const g=f.service
      assert(!laneLinks(v,m)&&!f.garage&&!f.approach)
      assert.equal(g.w,code===-3?1.556:.92)
      assert(Math.abs(g.t)+g.w*.5+.17<f.front.w*.5)
      if(g.paired)stats.paired++
      else stats.single++
    }else{
      assert(laneOverlap(world,f.garage,way,stamp))
      assert(!laneOverlap(world,f.garage,way,stamp+1))
      assert.equal(laneLinks(v,m).length,1)
      stats.lanes++
    }
    const lines=edges(corners(m.r[1],m.s))
    const old={...original,garage:{...original.garage,t:original.garage.t+.05}}
    yardOpening(world,m,old,lines)
    assert.equal(old.garage.t,original.garage.t+.05)
    const changed=m.r.slice()
    changed[1]=m.r[1].slice()
    changed[1][0]++
    const stale={...original}
    yardOpening(world,{...m,r:changed},stale,lines)
    assert.equal(stale.garage,original.garage)
  }
}
assert.equal(seen.size,storage.size)
if(all)assert.equal(stats.single+stats.paired+stats.lanes,seen.size)
assert(stats.paired>0&&stats.single>0&&stats.lanes>0)
console.log({registered:storage.size,...stats})
