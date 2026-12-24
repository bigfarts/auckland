// Compare the active building, collision and distant geometry layers.
// Absence of a local roof measurement by itself must never remove a house.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {walkingProbe,verifyRanges} from './open-paving-probes.mjs'
import {estatePlans,estateRanges} from '../src/auckland/architecture-estate-data.js'
import {openGround} from '../src/auckland/architecture-paving.js'
import {structureStamp,laneFallback,laneStamp} from '../src/auckland/architecture-plan-stamp.js'
import {within,pathBounds} from '../src/auckland/world.js'
import review from '../scripts/auckland/estate-grounds.json' with {type:'json'}

const {world,area,get}=district()
const seen=new Set()
const read=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))

function guards(s,r,owner,paths){
  const edit=(q,h,d,roads=s.r)=>{
    const objects={b:h?[q,h]:[q],d,r:roads}
    openGround(s.i,s.j,objects)
    return objects.b
  }
  assert.deepEqual(edit(r,owner),[owner])
  assert.deepEqual(edit(r,null),[r])
  for(const [link,stamp] of paths){
    const changed=s.r.map(q=>q[0]===link&&laneStamp(q)===stamp?
      [...q.slice(0,2),q[2]+1,...q.slice(3)]:q)
    assert.deepEqual(edit(r,owner,null,changed),[r,owner])
  }
  for(const k of [0,1,2,3,4,5,6,7,8,9,12,13]){
    const changed=structuredClone(r)
    if(k===1)changed[1][0]++
    else changed[k]=k===9?'new':k>9?[2]:changed[k]+1
    assert.deepEqual(edit(changed,owner),[changed,owner])
  }
  for(const k of [0,1,2,6]){
    const other=structuredClone(owner)
    if(k===1)other[1][0]++
    else other[k]++
    assert.deepEqual(edit(r,other),[r,other])
  }
  const box=pathBounds(r[1],.1,s.x,s.z)
  area(box.x,box.z,170)
  assert(!s.b.some(q=>q[0]===r[0]))
  assert(![...world.houses(box.x,box.z,35)].some(m=>m.id===r[0]))
  let checks=0
  const inside=(x,z)=>within(r[1],x-s.x,z-s.z,.1)
  for(let x=box.a+.5;x<box.c;x+=.75)for(let z=box.b+.5;z<box.d;z+=.75){
    if(!inside(x,z)||!inside(x-.55,z)||!inside(x+.55,z)||!inside(x,z-.55)||!inside(x,z+.55))continue
    // Part of a former garage can sit under the verified terrace.
    if(world.blocked(x,z,.11,m=>m.id===owner[0]))continue
    assert(!world.blocked(x,z,.11),'Remaining house collision '+[r[0],x,z])
    if(!checks)assert.deepEqual(edit(r,owner,[[x-s.x,z-s.z]]),[r,owner])
    checks++
  }
  assert(checks>0)
  return checks
}

let spans=0,checks=0
for(const [key,page] of Object.entries(estatePlans)){
  const s=get(key),raw=read('sheets/'+key)
  const rows=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
  for(const entry of page){
    const [id,stamp,kind,other,digest,use]=entry
    assert(id>0&&id!==other&&!seen.has(id))
    seen.add(id)
    const r=rows.find(q=>q[0]===id),owner=s.b.find(q=>q[0]===other)
    assert(laneFallback(r,kind)&&structureStamp(r)===stamp)
    assert(owner&&structureStamp(owner)===digest&&owner[6]===use)
    const ref=review.find(q=>q[0]===key&&q[1]===id)
    const paths=ref[22]
    assert.deepEqual([...ref.slice(1,6),ref[16],...(paths.length?[paths]:[])],entry)
    assert(ref[7]<=75&&ref[10]>=15&&ref[11]>=5&&ref[12]>=2)
    assert(ref[13]>=14&&ref[13]>=ref[19]*.89&&ref[14]<=2150&&(ref[17]<=2150||ref[17]<=4000&&paths.length))
    assert(ref[18]>=ref[21]*.78&&ref[21]>=ref[10]*.80)
    checks+=guards(s,r,owner,paths)
  }
  spans+=verifyRanges(read('outlook/'+key),key,s.i,s.j,estateRanges[key],page.length)
}
assert.equal(seen.size,review.length)
assert.equal(spans,review.length)

// The 1 m surface is low over this garage as well, but the later native
// photograph shows a red roof. Keep its physical and visual records.
assert(get('-1_3').b.some(r=>r[0]===4033267))

// Follow the current road and path geometry with the pedestrian worker.
let metres=0,probes=0,maxStep=0
for(const row of review)for(const [way,clip] of row[22]){
  const [key,id]=row
  const s=get(key),raw=read('sheets/'+key)
  const r=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b.find(q=>q[0]===id)
  const roads=s.r.filter(q=>q[0]===way&&laneStamp(q)===clip)
  assert.equal(roads.length,1)
  const [road]=roads
  assert(!(road[4]&14))
  const probe=walkingProbe(world,area)
  probe.walk(s,r,road,2.5)
  const track=probe.stats()
  // A path can cross the raised kerb of another street.
  assert(track.maxStep<(road[1]===12 ? .13 : .06))
  probes+=track.probes
  metres+=track.metres
  maxStep=Math.max(maxStep,track.maxStep)
}
console.log({plans:seen.size,spans,checks,metres,probes,maxStep})
assert(metres>110&&probes>6000)
