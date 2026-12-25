// Exercise the cold walking decoder, two near entrance meshes and the
// signed skyline for roofs with unchanged prior thresholds and landings.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {compareEntrances,clearEntrance} from '../scripts/auckland/roof-entry-check.mjs'
import {archived} from '../scripts/auckland/roof-halls-mesh.mjs'
import {previous} from '../scripts/auckland/roof-spans.mjs'
import {encodeFaces} from '../scripts/auckland/roof-cell-table.mjs'
import {entryFaces} from '../src/auckland/architecture-entry-facets-data.js'
import {entranceModel,markEntryPage} from '../src/auckland/architecture-entry-facets.js'
import {readCellFaces} from '../src/auckland/architecture-cell-facets.js'
import {applyFacets} from '../src/auckland/architecture-facet-plan.js'
import {pitchStamp} from '../src/auckland/architecture-hips.js'
import {corners,edges,openingHeight,eaveDrop} from '../src/auckland/roofs.js'
import {measuredHeight} from '../src/auckland/architecture-ridges.js'

const results=compareEntrances(entryFaces,true)
let garages=0,panels=0,stairs=0,treads=0,minimum=Infinity
for(const row of results){
  assert(clearEntrance(row),'Changed entrance '+row.id)
  if(row.tiers[0].garage)garages++
  stairs+=row.tiers[0].stairTests
  treads+=row.tiers[0].treads
  for(const tier of row.tiers){
    panels+=tier.panels
    minimum=Math.min(minimum,tier.ceiling)
  }
}
const {get}=district(),ids=new Set()
let planes=0,probes=0
for(const [key,text] of Object.entries(entryFaces)){
  const s=get(key),{i,j}=s
  const page=readCellFaces(text)
  assert.equal(encodeFaces(page),text)
  const {n,size,p}=archived(key)
  const spans=previous(i,j,p,n,size)
  assert.deepEqual(page.slice(0,2),[n,size])
  for(const [first,count,,source,stamp] of page.slice(2)){
    const id=source[0]
    assert(!ids.has(id))
    ids.add(id)
    const r=s.b.find(b=>b[0]===id)
    const m={id,r,s},original=entranceModel(m)
    assert.notEqual(original.r,r)
    assert.equal(pitchStamp(original.r),stamp)
    assert.deepEqual(r[12],source[12])
    assert.deepEqual(r[1],source[1])
    assert.equal(r[7],original.r[7])
    const changed=structuredClone(original.r)
    changed[1][1]++
    const copy=structuredClone(changed)
    applyFacets(i,j,[changed],markEntryPage(page))
    assert.deepEqual(changed,copy)
    const stale={id,s,r:changed}
    assert.equal(entranceModel(stale),stale)
    const crossing=spans.filter(t=>t.first<first+count&&t.end>first)
    assert.equal(crossing.length,1)
    assert.deepEqual([crossing[0].first,crossing[0].end],[first,first+count])
    assert.equal(crossing[0].r[0],id)
    assert.deepEqual(crossing[0].r[12],source[12])
    const ring=corners(r[1],s),lines=edges(ring),h=openingHeight(m,lines)
    const y=measuredHeight(r[12],ring,r[3]*.1,eaveDrop(r))
    planes+=r[12][2]
    for(const e of lines)for(const t of [0,.25,.5,.75,1,...y.bends(e)]){
      const x=e.x+t*(e.u-e.x),z=e.z+t*(e.v-e.z),level=h(x,z)
      assert(Number.isFinite(level)&&level>1.95&&level<=r[4]*.1+.17,id+' eave '+level)
      assert(Math.abs(level-y(x,z))<1e-7,id+' inconsistent elevation')
      probes++
    }
  }
  const [first,count,,r]=page[2]
  const altered=Buffer.from(p)
  altered[first+Math.floor(count/2)]^=1
  assert(!previous(i,j,altered,n,size).some(t=>t.r?.[0]===r[0]&&t.r[12]?.[0]===r[12][0]))
}
assert.equal(results.length,ids.size)
// The closed-drive survey retires one inferred shutter on both plans.
assert.deepEqual([ids.size,planes,garages,treads,stairs,panels],[127,594,11,170,891,3312])
console.log({houses:ids.size,planes,garages,treads,stairs,panels,minimum,probes})
