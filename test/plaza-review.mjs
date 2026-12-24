// node test/plaza-review.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {walkingProbe,verifyRanges} from './open-paving-probes.mjs'
import review from '../scripts/auckland/plaza-review.json' with {type:'json'}
import {openGround,surfaceStamp} from '../src/auckland/architecture-paving.js'
import {plazaPlans,plazaUses,plazaRanges} from '../src/auckland/architecture-plaza-data.js'
import {laneStamp,structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {dwelling} from '../src/auckland/architecture-front.js'
import {within,pathBounds} from '../src/auckland/world.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {pavilionSurvey} from '../src/auckland/architecture-pavilion-plan.js'

const {world,area,get}=district()
const {walk,stats}=walkingProbe(world,area)
const counted=new Set()
let interiors=0,ranges=0
function read(page){
  const url=new URL('../Auckland-data/'+page+'.js',import.meta.url)
  return gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
}

for(const [key,entries] of Object.entries(plazaPlans)){
  const s=get(key),raw=read('sheets/'+key),original=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
  const light=unpackSheet(raw)
  for(const [id,stamp,kind,way,digest,source] of entries){
    const r=original.b.find(q=>q[0]===id)
    assert(!counted.has(id)&&id>0&&structureStamp(r)===stamp&&r.length===9&&r[6]===kind)
    counted.add(id)
    const row=review.find(q=>q[0]===key&&q[1]===id)
    assert.deepEqual(row.slice(2,7),[stamp,r.slice(3,9),way,digest,source])
    const owner=way?s.r.find(q=>q[0]===way&&laneStamp(q)===digest):s.a.find(q=>surfaceStamp(q,source)===digest)
    assert(owner)
    const edit=(q,reference,d)=>{
      const data={b:[q],[way?'r':'a']:reference?[reference]:[],d}
      openGround(s.i,s.j,data)
      return data.b
    }
    assert(!edit(r,owner).length)
    assert.deepEqual(edit(r,null),[r])
    const revised=structuredClone(owner)
    revised[way?7:2][0]++
    assert.deepEqual(edit(r,revised),[r])
    for(const k of [0,1,2,3,4,5,6,7,8,9,12,13]){
      const q=structuredClone(r)
      if(k===1)q[1][0]++
      else q[k]=k===9?'new':k>9?[2]:q[k]+1
      assert.deepEqual(edit(q,owner),[q])
    }
    const box=pathBounds(r[1],.1,s.x,s.z)
    area(box.x,box.z,185)
    assert(!s.b.some(q=>q[0]===id)&&!light.b.some(q=>q[0]===id))
    assert(![...world.houses(box.x,box.z,50)].some(q=>q.id===id))
    const inside=(x,z)=>within(r[1],x-s.x,z-s.z,.1)
    const previous=interiors
    for(let x=box.a+.4;x<box.c;x+=.8)for(let z=box.b+.4;z<box.d;z+=.8){
      if(!inside(x,z)||!inside(x+.45,z)||!inside(x-.45,z)||!inside(x,z+.45)||!inside(x,z-.45))continue
      assert(!world.blocked(x,z,.18),'Residual collision '+[id,x,z])
      if(previous===interiors)assert.deepEqual(edit(r,owner,[[x-s.x,z-s.z]]),[r])
      interiors++
    }
    assert(interiors>previous)
    // Cross the former circular tent site on the plaza and exercise the
    // two public through paths on actual surveyed worker geometry.
    if(id===3972584)walk(s,r,{7:[1168*20,710*20,1211*20,710*20]},23)
    if(id===3954639)walk(s,r,owner,10)
    if(id===4180957)walk(s,r,s.r.find(q=>q[0]===1448368811),17)
  }
  const [n,size,...spans]=plazaRanges[key],archive=read('outlook/'+key)
  const removed=spans.filter(q=>!q[3])
  ranges+=verifyRanges(archive,key,s.i,s.j,[n,size,...removed],entries.length-(key==='1_-1'?1:0))
  // The first review preserves the original roof and classifies the
  // container. A later measured plan can supersede that exact stage.
  for(const [id,stamp,sig,source,digest,name] of plazaUses[key]||[]){
    assert(!counted.has(id))
    counted.add(id)
    const originalRow=original.b.find(q=>q[0]===id)
    assert.equal(structureStamp(originalRow),stamp)
    assert.deepEqual(originalRow.slice(3,9),sig)
    const planes=JSON.parse(read('roofs/'+key))[id]
    const prior=[...originalRow,'',[],[],planes]
    const a=s.a.filter(q=>surfaceStamp(q,source)===digest)
    openGround(s.i,s.j,{a,b:[prior]})
    assert.deepEqual(prior.slice(0,6),originalRow.slice(0,6))
    assert.deepEqual(prior[12],planes)
    assert.equal(prior[9],name)
    const r=s.b.find(q=>q[0]===id)
    const match=pavilionSurvey(r)
    assert.deepEqual(r,match?.r||prior)
    if(match)assert.deepEqual(match.original,prior.slice(2))
    assert(!dwelling(r)&&r[6]===4&&r[9]===name)
    assert.deepEqual(light.b.find(q=>q[0]===id).slice(0,10),r.slice(0,10))
    const {x,z}=pathBounds(r[1],.1,s.x,s.z)
    area(x,z,125)
    assert(world.blocked(x,z,.12))
    for(const change of [{9:'New tenant'},{5:99},{13:[1]},{11:[[1,2,3,4,5,6]]}]){
      const q=Object.assign(structuredClone(originalRow),change)
      openGround(s.i,s.j,{a,b:[q]})
      assert.equal(q[6],1)
    }
    const first=spans.find(q=>q[3]?.[0]===id)[0]
    const p=archive.subarray(24+14*archive.readUInt32LE(8))
    const lookup=()=>registeredBuildings(s.i,s.j,p,n,size)?.find(q=>q.first===first)
    assert.deepEqual(lookup().r,r)
    p[first]^=1
    assert(!lookup())
    p[first]^=1
    ranges++
  }
}
assert.equal(counted.size,review.length)
assert.equal(ranges,review.length-1)
assert(stats().maxStep<.06)
console.log({reviewed:counted.size,interiors,ranges,...stats()})
