import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {plantedCrossings} from '../scripts/auckland/planted-crossings.mjs'
import {gardenEntry,gardenStamp} from '../src/auckland/architecture-garden-entry.js'
import planted from '../src/auckland/architecture-planted-drives.js'
import closed from '../src/auckland/architecture-closed-drives.js'
import blocked from '../src/auckland/architecture-blocked-shutters.js'
import unserved from '../src/auckland/architecture-unserved-data.js'
import gardens from '../src/auckland/architecture-garden-data.js'
import widths from '../src/auckland/architecture-width-data.js'
const pages=JSON.parse(readFileSync(new URL('./planted-pages.json',import.meta.url)))
const records=new Map(planted),ids=Object.values(pages).flat()
assert.equal(ids.length,new Set(ids).size)
assert.deepEqual(new Set(ids),new Set(records.keys()))

function guard(m,f,row){
  const {id}=m,g=f.garage
  assert.equal(gardenStamp(m,f),row[0])
  assert.equal(row.length,4)
  assert(row.every(Number.isInteger)&&row[3]>=115&&row[3]<350)
  assert(![gardens,blocked,closed,unserved,widths].some(table=>table.has(id)))
  function retain(change,roadAt=()=>null){
    const proposed={...f,...change}
    const saved=proposed.garage
    gardenEntry({roadAt},m,proposed,[])
    assert.equal(proposed.garage,saved)
    assert(!proposed.gardenFront)
  }
  retain({door:{...f.door,observed:true}})
  retain({door:{...f.door,t:f.door.t+.09}})
  retain({garage:{...g,inferred:false}})
  retain({garage:{...g,w:g.w+.08}})
  retain({approach:true})
  // A lane formerly absent near the curb must veto this retirement,
  // even if it does not reach the wall or affect the original stamp.
  retain({},(x,z,r,select,centre)=>{
    const lane={k:21,flags:0}
    if(centre&&Math.hypot(x-g.x,z-g.z)>2.8&&select(lane))return {road:lane}
  })
  try{
    widths.set(id,[1])
    retain({})
  }finally{widths.delete(id)}
}
const {accepted,failed}=plantedCrossings(pages,records,guard)
assert.deepEqual(planted,records)
assert.deepEqual([...failed],[])
assert.equal(accepted.size,records.size)
const totals={sites:accepted.size,pages:Object.keys(pages).length,steps:0,metres:0,upper:0,wide:0}
for(const a of accepted.values()){
  totals.steps+=a.steps
  totals.metres+=a.length
  if(a.upper)totals.upper++
  if(a.edge[4]>4)totals.wide++
}
console.log(totals)
assert(totals.wide&&totals.upper&&totals.steps)
