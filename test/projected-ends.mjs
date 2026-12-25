// Replay both access plans and all three house tiers for every released site.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {emptyWall,fittedWall} from './projected-clearance.mjs'
import {edges,corners} from '../src/auckland/roofs.js'
import {finishFor} from '../src/auckland/access-surface.js'
import {padOpening} from '../src/auckland/architecture-pad-openings.js'
import entries from '../src/auckland/architecture-entry-bays.js'
import records from '../src/auckland/architecture-projected-data.js'

const read=k=>JSON.parse(readFileSync(new URL(k,import.meta.url)))
const pages=read('./projected-pages.json')
const review=new Map(read('../scripts/auckland/projected-review.json'))
const {get,world}=district(),seen=new Set()
const totals={primary:0,wing:0,single:0,double:0,upperStorey:0}

function guard(m,f){
  const lines=edges(corners(m.r[1],m.s))
  const main=lines.findIndex(e=>e.cx===f.front.cx&&e.cz===f.front.cz)
  assert(main>=0)
  lines[main]=f.front
  function run(shell,change,w=world){
    const trial={...f,...change}
    padOpening(w,shell,trial,lines)
    return trial.garage||trial.wing?.garage
  }
  assert(run(m,{}))
  const r=m.r.slice()
  r[1]=r[1].slice()
  r[1][0]++
  assert(!run({...m,r},{}))
  assert(!run(m,{door:{...f.door,t:f.door.t+.1}}))
  assert(!run(m,{door:{...f.door,observed:true}}))
  assert(!run(m,{near:{road:{...f.near.road,id:f.near.road.id+1}}}))
  assert(!run(m,{approach:{drive:true}}))
  assert(!run(m,{}, {roadAt:()=>({road:{k:21}})}))
  assert(!entries.has(m.id))
  try{
    entries.set(m.id,[0])
    assert(!run(m,{}))
  }finally{entries.delete(m.id)}
}

for(const [key,ids] of Object.entries(pages)){
  const active=new Map()
  for(const id of ids){
    const row=records.get(id)
    assert(row&&row.length===5&&row.every(Number.isInteger))
    assert.deepEqual(row,review.get(id))
    assert(!seen.has(id))
    active.set(id,row)
    records.delete(id)
  }
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const houses=()=>world.houses(s.x+600,s.z+600,600)
  const before=new Map()
  for(const m of houses()){
    if(!active.has(m.id))continue
    const snap=emptyWall(world,m)
    if(typeof snap==='string')assert.fail(m.id+' old '+snap)
    assert.equal(snap.stamp,active.get(m.id)[0])
    before.set(m.id,{snap,m})
  }
  for(const [id,row]of active)records.set(id,row)
  for(const {snap,m}of before.values())guard(m,snap.f)
  world.tiles.set(key,{...s,houses:undefined,houseMasks:undefined,lots:undefined})
  for(const m of houses()){
    if(!active.has(m.id))continue
    const row=active.get(m.id)
    const after=fittedWall(world,m,before.get(m.id).snap,row)
    if(typeof after==='string')assert.fail(m.id+' new '+after)
    const {f,q}=after,p=q.drive
    const g=f.garage||f.wing.garage
    assert.equal(finishFor(p).kind,0)
    assert(!p.priorPad&&!p.grassCentre)
    assert.equal(p.padInk,Math.min(22,Math.max(0,Math.round(.3*(187-row[4])))))
    assert.equal(g.padFinish.light,row[4])
    assert.equal(g.w>4,row[3]>400)
    assert.equal(Number(!!f.wing)+Number(!!f.garage),1)
    totals[f.wing?'wing':'primary']++
    totals[g.w>4?'double':'single']++
    if(m.r[7]===2)totals.upperStorey++
    seen.add(m.id)
  }
}
assert.equal(seen.size,records.size)
assert.equal(seen.size,review.size)
assert(Object.values(totals).every(v=>v>0))
console.log({...totals,pages:Object.keys(pages).length})
