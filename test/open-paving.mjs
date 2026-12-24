// Check both real source archives, then walk the restored carriageways
// against the same local solid, parking and planting data as a street worker.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {openPaving,openGround,surfaceStamp} from '../src/auckland/architecture-paving.js'
import {laneStamp,structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {pavingPlans,pavingRanges} from '../src/auckland/architecture-paving-data.js'
import {groundPlans,groundRanges} from '../src/auckland/architecture-ground-data.js'
import paving from '../scripts/auckland/open-paving.json' with {type:'json'}
import ground from '../scripts/auckland/open-ground.json' with {type:'json'}
import {within,pathBounds} from '../src/auckland/world.js'
import {walkingProbe,verifyRanges} from './open-paving-probes.mjs'

const {world,area,get}=district()
const ids=new Set()

function read(page){
  const url=new URL('../Auckland-data/'+page+'.js',import.meta.url)
  return gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
}

function inspect(s,r,way,digest,source,apply,walk){
  const owner=way?s.r.find(q=>q[0]===way&&laneStamp(q)===digest):s.a.find(q=>surfaceStamp(q,source)===digest)
  assert(owner)
  const edit=(q,context,d)=>{
    const data={b:[q],[way?'r':'a']:context?[context]:[],d}
    apply(s.i,s.j,data)
    return data.b
  }
  assert(!edit(r,owner).length)
  assert.deepEqual(edit(r,null),[r])
  const revised=structuredClone(owner)
  revised[way?7:2][0]++
  assert.deepEqual(edit(r,revised),[r])
  assert.deepEqual(edit(r,[owner[0]+1,...owner.slice(1)]),[r])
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
  let interior=0
  for(let x=box.a+.45;x<box.c;x+=.78)for(let z=box.b+.45;z<box.d;z+=.78){
    if(!inside(x,z)||!inside(x+.43,z)||!inside(x-.43,z)||!inside(x,z+.43)||!inside(x,z-.43))continue
    assert(!world.blocked(x,z,.19),'Interior overlaps another building '+[r[0],x,z])
    if(!interior)assert.deepEqual(edit(r,owner,[[x-s.x,z-s.z]]),[r])
    interior++
  }
  assert(interior>0)
  if(way)walk(s,r,owner,2.66)
  return interior
}

function verify(plans,ranges,records,apply){
  const {walk,stats}=walkingProbe(world,area)
  let count=0,spans=0,interior=0,pads=0
  for(const [key,entries] of Object.entries(plans)){
    const s=get(key),raw=read('sheets/'+key)
    const rows=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
    for(const [id,stamp,kind,way,digest,source=7] of entries){
      assert(id>0&&!ids.has(id))
      ids.add(id)
      const r=rows.find(q=>q[0]===id)
      assert.equal(structureStamp(r),stamp)
      assert.equal(r[6],kind)
      const reference=records.find(q=>q[0]===key&&q[1]===id)
      assert.deepEqual(reference.slice(2,6),[stamp,kind,way,digest])
      assert(reference[7]<=75&&reference[11]>=5&&reference[12]>=2&&reference[13]>=14&&reference[14]<=350)
      if(apply===openGround){
        assert.equal(source,reference[16])
        assert(reference[10]>=15&&reference[17]>=0&&reference[17]<=710)
        assert(way?source===0:[3,4,7].includes(source))
      }
      interior+=inspect(s,r,way,digest,source,apply,walk)
      count++
      if(!way)pads++
    }
    spans+=verifyRanges(read('outlook/'+key),key,s.i,s.j,ranges[key],entries.length)
  }
  const {probes,metres,maxStep}=stats()
  assert.equal(count,records.length)
  assert.equal(spans,count)
  console.log({plans:count,spans,interior,pads,lanes:count-pads,metres,probes,maxStep})
  assert(maxStep<.06)
  if(apply===openPaving)assert(probes>6000&&metres>105)
  else assert(probes>4700&&metres>87)
}

verify(pavingPlans,pavingRanges,paving,openPaving)
verify(groundPlans,groundRanges,ground,openGround)
