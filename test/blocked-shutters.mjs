import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {reviewShutter} from './unserved-clearance.mjs'
import {shutterSite,shutterLayout} from '../scripts/auckland/shutter-layout.mjs'
import {frontage} from '../src/auckland/architecture-front.js'
import {entranceModel} from '../src/auckland/architecture-entry-facets.js'
import {gardenStamp,gardenEntry} from '../src/auckland/architecture-garden-entry.js'
import blocked from '../src/auckland/architecture-blocked-shutters.js'
import unserved from '../src/auckland/architecture-unserved-data.js'
import widths from '../src/auckland/architecture-width-data.js'
import projections from '../src/auckland/architecture-projected-data.js'
import aprons from '../src/auckland/architecture-lane-apron-data.js'

const pages=JSON.parse(readFileSync(new URL('blocked-shutter-pages.json',import.meta.url)))
const records=new Map(blocked)
const seen=new Set()
const prior=district(),after=district()
const totals={sheets:0,houses:0,wide:0,upper:0,solids:0}

function guards(world,m,f){
  const {id}=m
  const source=entranceModel(m)
  assert.deepEqual(records.get(id),[gardenStamp(source,f)])
  assert(f.garage.inferred&&!f.garage.observed&&!f.door.observed)
  function preserved(change,w=world){
    const trial={...f,...change}
    const current=trial.garage
    gardenEntry(w,source,trial,[])
    assert.equal(trial.garage,current)
    assert(!trial.gardenFront)
  }
  preserved({garage:{...f.garage,inferred:false}})
  preserved({garage:{...f.garage,observed:true}})
  preserved({garage:{...f.garage,w:f.garage.w+.06}})
  preserved({door:{...f.door,observed:true}})
  preserved({door:{...f.door,t:f.door.t+.11}})
  preserved({approach:{drive:true}})
  preserved({}, {roadAt:(x,z,r,select)=>select({k:21,flags:0})?{}:null})
  for(const table of [widths,projections,aprons]){
    assert(!table.has(id))
    try{
      table.set(id,[1])
      preserved({})
    }finally{table.delete(id)}
  }
}

for(const [key,ids]of Object.entries(pages)){
  totals.sheets++
  blocked.clear()
  const before=new Map()
  for(const id of ids){
    const {m,b}=shutterSite(prior,key,id)
    assert(m.id>0&&!seen.has(m.id)&&records.has(m.id)&&!unserved.has(m.id))
    assert.equal(m.r[6],1)
    const state=reviewShutter(prior.world,m)
    if(typeof state==='string')assert.fail([key,m.id,'before',state].join(' '))
    before.set(m.id,{m,state,f:frontage(b,m),profile:shutterLayout(prior.world,m)})
    seen.add(m.id)
  }
  assert.equal(before.size,ids.length)
  for(const [id,record]of records)blocked.set(id,record)
  for(const {m,f}of before.values())guards(prior.world,m,f)
  for(const id of ids){
    const {m}=shutterSite(after,key,id)
    const old=before.get(m.id)
    assert.deepEqual(m.r,old.m.r)
    const revised=reviewShutter(after.world,m,old.state)
    if(typeof revised==='string')assert.fail([key,m.id,'after',revised].join(' '))
    assert.deepEqual(revised.door,old.f.door)
    const updated=shutterLayout(after.world,m)
    assert.deepEqual(updated,old.profile)
    totals.solids+=updated.solids.flat().length
    totals.houses++
    if(old.f.garage.w>4)totals.wide++
    if(m.r[7]===2)totals.upper++
  }
}
assert(totals.upper&&totals.wide)
assert.equal(totals.houses,records.size)
assert.equal(seen.size,records.size)
console.log(totals)
