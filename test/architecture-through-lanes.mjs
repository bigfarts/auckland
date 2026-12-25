// Check both real source archives, then walk the restored carriageways
// against the same local solid, parking and planting data as a street worker.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'
import {applyReconciliation} from '../src/auckland/architecture-reconcile.js'
import {laneStamp,structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {lanePlans,laneRanges} from '../src/auckland/architecture-lane-data.js'
import {streetPlans} from '../src/auckland/architecture-street-openings.js'
import {surveyedEaves} from '../src/auckland/architecture-eaves.js'
import {walkingProbe,verifyRanges} from './open-paving-probes.mjs'

const {world,area,get}=district()
const ids=new Set(),{walk,stats}=walkingProbe(world,area)
let spans=0

function read(page){
  const url=new URL('../Auckland-data/'+page+'.js',import.meta.url)
  return gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
}

function checkEdits(s,original,road){
  const {i,j}=s
  assert.deepEqual(surveyBuildings(i,j,[structuredClone(original)]),[])
  assert.equal(surveyedEaves(s,original),original,'Duplicate roof correction')
  assert(!s.b.some(q=>q[0]===original[0]))
  for(const field of [0,1,2,4,7,null]){
    const modified=structuredClone(road),rows=[structuredClone(original)]
    if(field===7)modified[7][0]++
    else if(field===4)modified[4]|=2
    else if(field!=null)modified[field]++
    applyReconciliation(i,j,rows,false,field===null?undefined:[modified])
    assert.deepEqual(rows,[original],'An unverified road removed a building')
  }
  for(const field of [1,2,3,4,5,6,7,8,9,10,11,12,13]){
    const revised=structuredClone(original)
    if(field===1)revised[1][0]++
    else if(field===9)revised[9]='New'
    else if(field>=10)revised[field]=[[1,2,3,4,5,6]]
    else revised[field]++
    const rows=[structuredClone(revised)]
    applyReconciliation(i,j,rows,false,[road])
    assert.deepEqual(rows,[revised],'A later survey must take priority')
    assert.equal(surveyBuildings(i,j,[structuredClone(revised)]).length,1)
  }
}

for(const [key,entries] of Object.entries(lanePlans)){
  const s=get(key),raw=read('sheets/'+key)
  const {b:rows,r:roads}=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
  for(const [id,stamp,,kind,way,digest] of entries){
    assert(id>0&&!ids.has(id))
    ids.add(id)
    const r=rows.find(q=>q[0]===id)
    assert.equal(structureStamp(r),stamp)
    assert.equal(r[6],kind)
    const road=roads.find(q=>q[0]===way&&laneStamp(q)===digest)
    assert([8,9,21].includes(road[1])&&!(road[4]&6))
    checkEdits(s,r,road)
    walk(s,r,road)
  }
  spans+=verifyRanges(read('outlook/'+key),key,s.i,s.j,laneRanges[key],entries.length)
}
// The later street review matched both old buildings on this way.
for(const id of [4084063,4084065]){
  assert(!ids.has(id)&&streetPlans['1_11'].some(q=>q[0]===id&&q[3]===507895904))
  assert(!get('1_11').b.some(q=>q[0]===id))
}
// Leave unmatched historical spans and crossings blocked by adjoining
// properties for separate review. A low centreline alone is insufficient.
for(const [key,id] of [['-4_2',4014150],['2_13',4145894],['1_13',4139502],['2_-5',3839148]]){
  assert(!ids.has(id)&&get(key).b.some(q=>q[0]===id))
}
const {probes,metres,maxStep}=stats()
assert.equal(ids.size,32)
assert.equal(spans,ids.size)
assert(maxStep<.06&&probes>15000&&metres>300)
console.log({plans:ids.size,spans,metres,probes,maxStep})
