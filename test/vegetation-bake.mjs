// node test/vegetation-bake.mjs
// Compare the exact surveyed rows and compact index with different
// schedules. Include a dense mixed page, a rural one and an unchanged
// native sheet. No assets are written.
import assert from 'node:assert/strict'
import {bakeTrees} from '../scripts/auckland/canopy-bake.mjs'
import {encodeChanges} from '../scripts/auckland/canopy-delta.mjs'
import {amendedCanopy,readCanopyChanges} from '../src/auckland/canopy-changes.js'
import {treePage,pages,loadChanges} from '../scripts/auckland/canopy-tables.mjs'

const index=loadChanges()
const native=pages.find(id=>!index.has(id))
const sites=['1_-1','-1_-2','6_2','-4_-1','-7_-6','4_10','3_-23',native]
assert(sites.every(id=>pages.includes(id)))
const data=page=>Buffer.from(page.buffer,page.byteOffset,page.byteLength)
async function bake(jobs){
  const edits=new Map(),rows=new Map()
  await bakeTrees(sites,jobs,({id,edit,page})=>{
    assert(!rows.has(id))
    rows.set(id,data(page))
    if(edit)edits.set(id,edit)
  })
  assert.equal(rows.size,sites.length)
  const packed=encodeChanges(edits)
  const changes=readCanopyChanges(packed)
  for(const id of sites)assert.deepEqual(data(amendedCanopy(treePage(id),changes)),rows.get(id),id)
  return {packed,rows}
}
for(const n of [0,1.5,4,NaN])await assert.rejects(bake(n),/--jobs/)
const expected=await bake(1)
for(const n of [2,3]){
  const actual=await bake(n)
  for(const id of sites)assert(actual.rows.get(id).equals(expected.rows.get(id)),id+' rows --jobs='+n)
  assert(actual.packed.equals(expected.packed),'compact index --jobs='+n)
}
console.log(sites.length,'pages match with one, two and three survey jobs')
