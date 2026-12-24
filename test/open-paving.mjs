// Check both real source archives, then walk the restored carriageways
// against the same local solid, parking and planting data as a street worker.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {openPaving,padStamp} from '../src/auckland/architecture-paving.js'
import {laneStamp,structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {pavingPlans,pavingRanges} from '../src/auckland/architecture-paving-data.js'
import records from '../scripts/auckland/open-paving.json' with {type:'json'}
import {within,pathBounds} from '../src/auckland/world.js'
import {walkingProbe,verifyRanges} from './open-paving-probes.mjs'

const {world,area,get}=district()
const ids=new Set(),{walk,stats}=walkingProbe(world,area)
let spans=0,interior=0,pads=0

function read(page){
  const url=new URL('../Auckland-data/'+page+'.js',import.meta.url)
  return gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
}

function inspect(s,r,way,digest){
  const owner=way?s.r.find(q=>q[0]===way&&laneStamp(q)===digest):s.a.find(q=>padStamp(q)===digest)
  assert(owner)
  const edit=(q,source)=>{
    const data={b:[q],[way?'r':'a']:source?[source]:[]}
    openPaving(s.i,s.j,data)
    return data.b
  }
  assert(!edit(r,owner).length)
  assert.deepEqual(edit(r,null),[r])
  const revised=structuredClone(owner)
  revised[way?7:2][0]++
  assert.deepEqual(edit(r,revised),[r])
  if(way)assert(!(owner[4]&14))
  for(const k of [0,1,2,3,4,5,6,7,8,9,12,13]){
    const q=structuredClone(r)
    if(k===1)q[1][0]++
    else q[k]=k===9?'new':k>9?[2]:q[k]+1
    assert.deepEqual(edit(q,owner),[q])
  }
  const box=pathBounds(r[1],.1,s.x,s.z)
  area(box.x,box.z,175)
  assert(!s.b.some(q=>q[0]===r[0]))
  assert(![...world.houses(box.x,box.z,30)].some(q=>q.id===r[0]))
  const inside=(x,z)=>within(r[1],x-s.x,z-s.z,.1)
  const old=interior
  for(let x=box.a+.45;x<box.c;x+=.78)for(let z=box.b+.45;z<box.d;z+=.78){
    if(!inside(x,z)||!inside(x+.43,z)||!inside(x-.43,z)||!inside(x,z+.43)||!inside(x,z-.43))continue
    assert(!world.blocked(x,z,.19),'Interior overlaps another building '+[r[0],x,z])
    interior++
  }
  assert(interior>old)
  if(way)walk(s,r,owner,2.66)
  else pads++
}

for(const [key,entries] of Object.entries(pavingPlans)){
  const s=get(key),raw=read('sheets/'+key)
  const rows=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
  for(const [id,stamp,kind,way,digest] of entries){
    assert(id>0&&!ids.has(id))
    ids.add(id)
    const r=rows.find(q=>q[0]===id)
    assert.equal(structureStamp(r),stamp)
    assert.equal(r[6],kind)
    const reference=records.find(q=>q[0]===key&&q[1]===id)
    assert.deepEqual(reference.slice(2,6),[stamp,kind,way,digest])
    assert(reference[7]<=75&&reference[11]>=5&&reference[12]>=2&&reference[13]>=14&&reference[14]<=350)
    inspect(s,r,way,digest)
  }
  spans+=verifyRanges(read('outlook/'+key),key,s.i,s.j,pavingRanges[key],entries.length)
}
const {probes,metres,maxStep}=stats()
assert.equal(ids.size,records.length)
assert.equal(spans,ids.size)
assert(maxStep<.06&&probes>6000&&metres>105)
console.log({plans:ids.size,spans,interior,pads,lanes:ids.size-pads,metres,probes,maxStep})
