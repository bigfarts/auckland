import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {reviewShutter} from './unserved-clearance.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {gardenStamp,gardenEntry} from '../src/auckland/architecture-garden-entry.js'
import prior from '../src/auckland/architecture-garden-data.js'
import records from '../src/auckland/architecture-unserved-data.js'
import bays from '../src/auckland/architecture-driveway-data.js'

const all=process.argv.includes('--all')
const {world,get}=district()
const pages=JSON.parse(readFileSync(new URL('unserved-pages.json',import.meta.url),'utf8'))
const seen=new Set(),checked=new Set()
const totals={grass:0,wall:0,wide:0,upper:0,remote:0}
for(const ids of Object.values(pages)){
  for(const id of ids){
    const record=records.get(id)
    assert(id>0&&record&&!seen.has(id)&&!prior.has(id)&&!bays.has(id))
    assert(record.length===1||record.length===3&&record[1]!==id&&record[1]>0)
    seen.add(id)
  }
}
assert.equal(seen.size,records.size)
function checkGuard(m,original,record){
  const {id}=m
  assert.equal(m.r[6],1)
  assert.equal(gardenStamp(m,original),record[0])
  const g=original.garage
  function skip(change,w=world){
    const f={...original,...change}
    const wanted=f.garage
    gardenEntry(w,m,f,[])
    assert.equal(f.garage,wanted)
    assert(!f.gardenFront)
  }
  skip({garage:{...g,inferred:false}})
  skip({garage:{...g,t:g.t+.04}})
  skip({door:{...original.door,t:original.door.t-.1}})
  skip({approach:{drive:true}})
  skip({}, {roadAt:(x,z,r,filter)=>filter({k:9,name:'',flags:0})?{road:{k:9}}:null})
  if(record.length===3){
    skip({}, {roadAt:()=>null,houses:()=>[]})
    records.set(id,[record[0],record[1],record[2]^1])
    skip({})
    records.set(id,record)
  }
  try{
    bays.set(id,[1])
    skip({})
  }finally{bays.delete(id)}
}

for(const [key,ids] of Object.entries(pages)){
  if(!all&&checked.size>=18&&totals.wall&&totals.grass&&totals.upper&&totals.wide)break
  const active=new Map()
  for(const id of ids){
    active.set(id,records.get(id))
    records.delete(id)
  }
  const s=get(key)
  const houses=()=>world.houses(s.x+600,s.z+600,600)
  world.tiles.clear()
  world.tiles.set(key,s)
  const b=new District(world,s.x,s.z,1200,0,1)
  const before=new Map()
  for(const m of houses()){
    if(!active.has(m.id))continue
    const snap=reviewShutter(world,m)
    if(typeof snap==='string')assert.fail(key+' '+m.id+' before '+snap)
    const f=frontage(b,m)
    assert.deepEqual(snap.old,f.garage)
    assert(f.garage.inferred&&!f.approach)
    before.set(m.id,{m,f,snap})
  }
  assert.equal(before.size,ids.length)
  for(const [id,record] of active)records.set(id,record)
  for(const {m,f} of before.values())checkGuard(m,f,active.get(m.id))
  world.tiles.set(key,{...s,houses:undefined,houseMasks:undefined,lots:undefined})
  for(const m of houses()){
    if(!active.has(m.id))continue
    const {f,snap}=before.get(m.id)
    const after=reviewShutter(world,m,snap)
    if(typeof after==='string')assert.fail(key+' '+m.id+' after '+after)
    assert.deepEqual(after.door,f.door)
    checked.add(m.id)
    if(active.get(m.id).length===1)totals.grass++
    else totals.wall++
    if(snap.old.w>4)totals.wide++
    if(m.r[7]===2)totals.upper++
    if(!f.near)totals.remote++
  }
}
console.log({total:records.size,checked:checked.size,...totals})
assert(totals.grass&&totals.wall&&totals.upper&&totals.wide)
if(all)assert.deepEqual(checked,seen)
