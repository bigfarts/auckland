// node test/architecture-overhead.mjs [--all]
// Compare against the immutable AKL2 plans, direct skyline and AKV2 spans.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'
import {dwelling} from '../src/auckland/architecture-front.js'
import {surveyBuildings,registeredBuildings} from '../src/auckland/architecture-registration.js'
import {applyOverhead,tierStamp} from '../src/auckland/architecture-overhead.js'
import {overheadPlans,overheadRanges} from '../src/auckland/architecture-overhead-data.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {daldyPlan} from '../src/auckland/architecture-daldy-plan.js'

const all=process.argv.includes('--all')
const read=name=>{
  const file=new URL('../Auckland-data/'+name+'.js',import.meta.url)
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}
const skyline=new Map(JSON.parse(read('skyline')).skyline.map(([i,j,rows])=>[i+'_'+j,rows]))
const examples=new Map([
  [-1426761429,[194]], // broad terrace below a horizontal return
  [3821574,[]],        // rising beam across both sides of the road
  [3821793,[]],
  [3767194,[118]],     // warehouse beneath a transmission corridor
  [-102141762,[98,169]], // keep the mixed surfaces at the edge of the roof
  [4018686,[]]
])
const seen=new Set(),walk=[]
let towers=0,packed=0,removed=0,triangles=0,oldFaces=0,newFaces=0
function valid(p,i){
  assert(p.every(Number.isFinite)&&i.length>0&&!(i.length%3)&&i.every(k=>3*k<p.length))
}
for(const [key,entries] of Object.entries(overheadPlans)){
  const [i,j]=key.split('_').map(Number)
  const raw=read('sheets/'+key),roof=read('roofs/'+key)
  const original=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
  const sheet=unpackSheet(raw,false,roof)
  const page=read('outlook/'+key),head=16+14*page.readUInt32LE(8)
  const n=page.readUInt32LE(head),size=page.readUInt32LE(head+4)
  const p=page.subarray(head+8,head+8+n*16+size)
  const suffix=JSON.parse(page.subarray(head+8+p.length))
  const active=registeredBuildings(i,j,p,n,size)||[]
  const ranges=overheadRanges[key]?.slice(2)||[]
  for(const [id,digest,mask] of entries){
    assert(!seen.has(id))
    seen.add(id)
    const old=original.find(r=>r[0]===id)
    assert.equal(tierStamp(old),digest)
    let fresh=sheet.b.find(r=>r[0]===id)
    // Check the intermediate removal of both crane contours even after
    // the six old site plans give way to the complete office.
    const superseded=id===3955092&&sheet.b.some(daldyPlan)
    if(superseded){
      assert(!fresh)
      fresh=structuredClone(old)
      applyOverhead(i,j,[fresh],false)
    }
    assert(fresh,'Missing walking owner '+id)
    const keep=old[10].filter((_,k)=>!(mask&(1<<k)))
    removed+=old[10].length-keep.length
    assert(keep.length<old[10].length)
    assert.deepEqual(fresh[10],keep)
    if(examples.has(id))assert.deepEqual(keep.map(t=>t[0]),examples.get(id))
    for(const change of [r=>r[1][0]++,r=>r[2]++,r=>r[3]++,r=>r[10][0][0]++,
      r=>r[10][0][1][0]++,r=>r[12]=[1],r=>r[14]=[1]]){
      const probe=structuredClone(old)
      change(probe)
      const save=structuredClone(probe)
      applyOverhead(i,j,[probe],false)
      assert.deepEqual(probe,save)
    }
    const again=structuredClone(fresh)
    applyOverhead(i,j,[again],false)
    assert.deepEqual(again,fresh)
    const direct=skyline.get(key)?.find(r=>r[0]===id)
    const run=r=>surveyBuildings(i,j,[structuredClone(r)])[0]
    let before,after
    if(direct){
      towers++
      assert(!ranges.some(q=>q[3][0]===id))
      before=direct
      after=run(direct)
      assert.deepEqual(run(suffix.find(r=>r[0]===id)),after)
    }else{
      packed++
      const match=ranges.find(q=>q[3][0]===id)
      assert(match,'Missing registration '+id)
      const [first,count,,source]=match,end=first+count
      before=source
      const overlaps=active.filter(q=>q.first<end&&q.end>first)
      assert.equal(overlaps.length,1)
      assert.deepEqual([overlaps[0].first,overlaps[0].end],[first,end])
      after=overlaps[0].r
      // Even one revised byte in a span revokes its registration.
      p[first]^=1
      assert(!registeredBuildings(i,j,p,n,size)?.some(q=>q.r?.[0]===id))
      p[first]^=1
      assert(!registeredBuildings(i,j,p,n,size+1)?.some(q=>q.r?.[0]===id))
    }
    assert.deepEqual(after[10],keep)
    assert.equal(tierStamp(after),tierStamp(fresh))
    assert.equal(Array.isArray(after[9]),dwelling(fresh))
    const prev=blocks([[i,j,[before]]]),next=blocks([[i,j,[after]]])
    valid(next.position,next.index)
    oldFaces+=prev.index.length/3
    newFaces+=next.index.length/3
    if(!superseded&&(all||examples.has(id)))walk.push([id,key,fresh])
  }
  if(ranges.length&&(all||entries.some(([id])=>examples.has(id)))){
    const city=outlook(page).city
    valid(city.position,city.index)
    const unused=new Uint8Array(n)
    for(const [first,count] of ranges)unused.fill(1,first,first+count)
    assert(city.index.every(k=>!unused[k]),'Unreplaced roof in '+key)
    // Unchanged baked triangles retain both endpoint order and winding.
    const saved=overheadRanges[key]
    delete overheadRanges[key]
    const prior=outlook(page).city
    overheadRanges[key]=saved
    const untouched=mesh=>mesh.index.filter(k=>k<n&&!unused[k])
    const a=untouched(city),b=untouched(prior)
    assert.equal(a.length,b.length)
    assert(a.every((v,k)=>v===b[k]))
  }
}
assert(oldFaces>newFaces)
assert([...examples.keys()].every(id=>seen.has(id)))
const {world,area}=district()
for(const [id,key,r] of walk){
  const [i,j]=key.split('_').map(Number)
  const {x,z}=pathBounds(r[1],.1,i*1200,j*1200)
  area(x,z,150)
  for(const level of [0,1,2]){
    const b=new District(world,x-.5,z-.5,1,level,1)
    homes(b)
    const {parts}=b.finish()
    assert(parts.length,'Missing walking geometry '+id)
    let high=-Infinity
    for(const p of parts){
      valid(p.p,p.i)
      for(let k=1;k<p.p.length;k+=3)high=Math.max(high,p.p[k])
      triangles+=p.i.length/3
    }
    if(id===-1426761429)assert(high>65&&high<69,'Crane reappeared or terrace lost')
  }
}
console.log({plans:seen.size,towers,packed,removed,oldFaces,newFaces,walking:walk.length,triangles})
