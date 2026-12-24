// Verify the actual walking sheets, signed approaches and AKV2 removals.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {walkingProbe,verifyRanges} from './open-paving-probes.mjs'
import {streetPlans,streetRanges} from '../src/auckland/architecture-street-openings.js'
import {openGround} from '../src/auckland/architecture-paving.js'
import {structureStamp,laneFallback,laneStamp} from '../src/auckland/architecture-plan-stamp.js'
import {within,pathBounds} from '../src/auckland/world.js'
import review from '../scripts/auckland/street-openings.json' with {type:'json'}

const {get,world,area}=district()
const read=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))

function guards(s,r,road){
  const check=(b,t,d)=>{
    const objects={b:[b],r:[t],d}
    openGround(s.i,s.j,objects)
    return objects.b.length
  }
  assert.equal(check(r,road),0)
  for(const k of [0,1,2,3,4,5,6,7,8,9,10,11,12,13]){
    const b=structuredClone(r)
    if(k===1)b[k][0]++
    else b[k]=k===9?'new':k>9?[2]:b[k]+1
    assert.equal(check(b,road),1)
  }
  for(const k of [0,1,2,4,7]){
    const t=structuredClone(road)
    if(k===7)t[k][0]++
    else t[k]++
    assert.equal(check(r,t),1)
  }
  const box=pathBounds(r[1],.1,s.x,s.z)
  area(box.x,box.z,170)
  assert(!s.b.some(b=>b[0]===r[0]))
  assert(![...world.houses(box.x,box.z,60)].some(m=>m.id===r[0]))
  const inside=(x,z)=>within(r[1],x-s.x,z-s.z,.1)
  let tested=0,retained=0
  for(let x=box.a+.5;x<box.c;x+=.65)for(let z=box.b+.5;z<box.d;z+=.65){
    if(!inside(x,z)||!inside(x-.55,z)||!inside(x+.55,z)||!inside(x,z-.55)||!inside(x,z+.55))continue
    if(!tested)assert.equal(check(r,road,[[x-s.x,z-s.z]]),1)
    // A corner can be occupied by an independently retained new house.
    if(world.blocked(x,z,.11)){
      assert(world.blocked(x,z,.11,m=>m.id<0&&[1,2,3].includes(m.r[6])))
      retained++
    }
    tested++
  }
  assert(tested>0&&retained<=tested*.1)
  return {tested,retained,small:(box.c-box.a)*(box.d-box.b)<18}
}

// Named regression sites get full 1.4 m approaches on both sides. The
// other checks cross each former wall and stop before unrelated street
// furniture, a neighbouring plan or the end of a clipped route.
const approaches=new Set([3657548,3657559,3657561,3657989,3825127,3825154,3825135])
let spans=0,checks=0,kept=0,probes=0,metres=0,maxStep=0
const seen=new Set()
for(const [key,page] of Object.entries(streetPlans)){
  const s=get(key),raw=read('sheets/'+key)
  const originals=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
  let small=0
  for(const entry of page){
    const [id,stamp,kind,way,digest]=entry
    assert(id>0&&!seen.has(id))
    seen.add(id)
    const r=originals.find(b=>b[0]===id)
    assert.equal(structureStamp(r),stamp)
    const ref=review.find(q=>q[0]===key&&q[1]===id)
    assert.deepEqual(entry.slice(0,5),ref.slice(1,6))
    if(ref[16]===2)assert.deepEqual(entry.slice(5),[0,[32,50,0,1,1,2]])
    else assert(laneFallback(r,kind)&&entry.length===5)
    assert(ref[7]<=75&&ref[10]>=10&&ref[11]>=ref[10]*.5&&ref[12]<=ref[10]*.21)
    assert(ref[13]>=2&&ref[14]>=ref[13]*.8&&ref[17]<=2150)
    const clips=s.r.filter(q=>q[0]===way&&laneStamp(q)===digest)
    assert.equal(clips.length,1)
    const [road]=clips
    assert(!(road[4]&14)&&road[1]===ref[19])
    const result=guards(s,r,road)
    checks+=result.tested
    kept+=result.retained
    if(result.small){
      assert.equal(kind,9)
      small++
    }
    const probe=walkingProbe(world,area)
    probe.walk(s,r,road,ref[20]===0 ? .1 : 1.4,approaches.delete(id) ? 1.4 : .1)
    const t=probe.stats()
    assert(t.maxStep<(road[1]===11||road[1]===12 ? .13 : .06))
    maxStep=Math.max(maxStep,t.maxStep)
    probes+=t.probes
    metres+=t.metres
  }
  spans+=verifyRanges(read('outlook/'+key),key,s.i,s.j,streetRanges[key],page.length-small)
}
assert.equal(approaches.size,0)
assert.equal(seen.size,review.length)
assert.equal(spans,review.length-3)
assert(metres>1500&&probes>60000)

// The aerial still shows two large roofs despite completely flat laser
// samples. Other controls are a measured house and a plan near an address.
for(const [key,id] of [['10_27',4171406],['10_28',4171409],['-8_-6',3657579]])
  assert(get(key).b.some(r=>r[0]===id))

// The street test alone must still preserve the plan near an address.
// A later survey registered all four adjoining roofs behind the parking
// bays, replacing it in the complete sheet only.
{
  const raw=read('sheets/-8_-6')
  const before=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
  openGround(-8,-6,before)
  assert(before.b.some(r=>r[0]===3657996))
  const after=get('-8_-6').b
  assert(!after.some(r=>r[0]===3657996))
  for(const id of [-1123767369,-1123767370,-1123767371,-1123767409])
    assert.equal(after.filter(r=>r[0]===id).length,1)
}
console.log({plans:seen.size,spans,checks,kept,metres,probes,maxStep})
