// node test/closed-drives.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {closedCrossings} from '../scripts/auckland/closed-drives.mjs'
import closed from '../src/auckland/architecture-closed-drives.js'

const pages=JSON.parse(readFileSync(new URL('./closed-drive-pages.json',import.meta.url)))
const records=new Map(closed)
const ids=Object.values(pages).flat()
assert.equal(ids.length,new Set(ids).size)
assert.deepEqual(new Set(ids),new Set(records.keys()))
const pass=closedCrossings(new Map(Object.entries(pages)),records)
assert.deepEqual(closed,records)
assert.equal(pass.size,records.size)
let upper=0,steps=0,retained=0,gain=0
for(const q of pass.values()){
  steps+=q.steps
  upper+=Number(q.upper)
  retained+=Number(q.mapped)
  gain+=q.final-q.initial
  assert(q.final>=q.initial+1.05)
  if(q.mapped){
    assert(Math.abs(q.initial-1.483)<.015)
    assert(Math.abs(q.final-2.986)<.015)
  }
}
assert.deepEqual([pass.size,upper,steps,retained],[79,5,147,1])
assert(gain>300)
console.log({surveyed:pass.size,upper,steps,retained,metres:gain})
