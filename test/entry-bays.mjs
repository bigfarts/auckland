// node test/entry-bays.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {verify} from './entry-aperture-check.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {hasEntry} from '../src/auckland/architecture-entrances.js'
import approaches from '../src/auckland/architecture-entry-bays.js'
import previous from '../src/auckland/architecture-driveway-data.js'
import sides from '../src/auckland/architecture-garage-data.js'
import links from '../src/auckland/architecture-lane-apron-data.js'

const {world,area}=district()
const read=name=>JSON.parse(readFileSync(new URL('../scripts/auckland/'+name+'.json',import.meta.url)))
const review=read('entry-review')
const audit=read('entry-bay-references')
assert.equal(audit.length,approaches.size)
assert.equal(review.length,audit.length)
const stats={new:0,relocated:0,narrower:0,wider:0,broad:0,walks:0,secondary:0}
const pages=new Set()
for(const [i,row] of audit.entries()){
  const [id,change,x,z,gx,gz,dx,dz,old,door,foot,support,earlier,inside,edge,borders]=row
  const data=approaches.get(id)
  assert(data,id)
  const [stamp,way,lane,face,index,t,cm]=data
  assert.deepEqual(review[i],[id,stamp,way,lane,index,cm,t])
  const width=cm*.01
  area(x,z,109)
  const m=[...world.houses(x,z,.023)].find(a=>a.id===id)
  assert(m&&m.r[6]===(door?1:9),id)
  assert(!previous.has(id)&&!links.has(id)&&!sides.has(id)&&!hasEntry(m),id)
  assert(width>=2.49&&width<=4.891&&support>=.79&&inside>=.927&&edge[0]>.57&&edge[1]<.21,id)
  assert.equal(!old,change==='new')
  if(change==='relocated'){
    assert(earlier<=.52&&support-earlier>.31,id)
    assert(Math.hypot(gx-old[0],gz-old[1])>.705,id)
  }
  if(change==='narrower')assert(Math.min(...borders)>.34&&width<3,id)
  const why=verify(world,{id,x,z,gx,gz,dx,dz,door,foot,width})
  assert(!why,why+' '+id)
  if(width>=4)stats.broad++
  if(face!==index&&door)stats.secondary++
  if(foot)stats.walks++
  stats[change]++
  pages.add(m.s.i+'_'+m.s.j)
  const plan=()=>frontage(new District(world,m.x-.01,m.z-.01,.02,0,1),m)
  // Test each invalidation independently, with a new frontage cache.
  approaches.delete(id)
  const original=plan()
  assert(!original.approach&&!original.wing)
  if(old)assert(Math.hypot(original.garage.x-old[0],original.garage.z-old[1])<.002,id)
  else assert(!original.garage,id)
  for(const field of [0,2,7]){
    const wrong=data.slice()
    wrong[field]++
    approaches.set(id,wrong)
    const f=plan()
    assert(!f.wing&&!f.approach,id)
    assert.deepEqual(f.garage,original.garage)
    assert.deepEqual(f.door,original.door)
  }
  approaches.set(id,data)
}
assert(stats.new>40&&stats.relocated>20&&stats.narrower>0&&stats.broad>30&&pages.size>=30)
console.log({accepted:approaches.size,pages:pages.size,...stats})
