// Compare the original, stale and current panel survey on both visible
// tiers. Retain measured and ambiguous boundaries and the actual walk.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkPanels} from '../scripts/auckland/panel-check.mjs'
import records from '../src/auckland/streetscape-panel-gap-data.js'

const data=JSON.parse(readFileSync(new URL('../scripts/auckland/panel-review.json',import.meta.url)))
const expected=[]
for(const [id,stamp,x,z,ax,az,bx,bz,tile,status,post,,,tone] of data){
  assert.match(tile,/^\w+_1000_\d{4}$/)
  if(status==='hold'){
    assert(!records.has(id))
    continue
  }
  const paved=status==='paved'
  assert(paved||status==='lawn')
  assert.deepEqual(records.get(id),[stamp,Number(paved)])
  if(post)assert(paved?tone<=110:tone>=120)
  expected.push({id,stamp,x,z,ax,az,bx,bz,paved,post})
}
assert.equal(expected.length,records.size)
const before=new Map(records)
const checked=checkPanels(expected)
assert.deepEqual(records,before)
assert.deepEqual(checked,expected)
const pavement=checked.filter(q=>q.paved).length
const removed=checked.filter(q=>q.paved&&q.post).length
const detached=checked.filter(q=>!q.paved&&q.post).length
assert.deepEqual([checked.length,pavement,removed,detached],[34,22,14,5])
console.log({panels:checked.length,pavement,removed,detached})
