// Check the near, light and archived roof evidence. --all covers every page.
// Supply --report=<generator JSON> to independently replay each packed span.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {shapeHash} from '../src/auckland/architecture-clearance.js'
import {appearanceFor} from '../src/auckland/architecture-appearance.js'
import {surveyTone,finishPackedTones,interiorPlan,interiorShape} from '../src/auckland/architecture-colour.js'
import {interiorPages} from '../src/auckland/architecture-interior-data.js'
import {tonePages as priorPages} from '../src/auckland/architecture-colour-data.js'
import {finishes} from '../src/auckland/architecture-residence.js'
import {dwelling,housePeriod} from '../src/auckland/architecture-front.js'
import {hash,pathBounds} from '../src/auckland/world.js'
import {roofColour} from '../src/auckland/homes.js'
import {withSeed} from '../src/mesh.js'

// Exercise each independent report by disabling the other table.
const interior=process.argv.includes('--interior')
const tonePages=interior?interiorPages:priorPages
const disabled=interior?priorPages:interiorPages
for(const key of Object.keys(disabled))delete disabled[key]
const read=(kind,key)=>{
  const url=new URL('../Auckland-data/'+kind+'/'+key+'.js',import.meta.url)
  if(existsSync(url))return gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
}
const file=process.argv.find(x=>x.startsWith('--report='))?.slice(9)
const expected=file?new Map(JSON.parse(readFileSync(file)).map(r=>[r.id,r])):null
const full=!!file||process.argv.includes('--all')
const bytes=v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength)
const stats={pages:0,roofs:0,vertices:0,shapes:0}
const seen=new Set(),keys=Object.keys(tonePages)
assert(keys.length)
const same=(a,b)=>bytes(a).equals(bytes(b))
for(const key of keys.filter((_,i)=>full||!(i%Math.max(1,Math.floor(keys.length/10))))){
  const page=tonePages[key]
  const s=unpackSheet(read('sheets',key),false,read('roofs',key))
  const raw=read('outlook',key)
  const head=16+14*raw.readUInt32LE(8),n=raw.readUInt32LE(head),size=raw.readUInt32LE(head+4)
  assert.equal(n,page[0])
  assert.equal(size,page[1])
  const p=raw.subarray(head+8)
  const tinted=outlook(raw).city
  const changes=[]
  for(const r of s.b){
    const id=r[0],tone=surveyTone(r,s)
    if(tone==null)continue
    assert((dwelling(r)||interior&&[4,6,9].includes(r[6]))&&!seen.has(id)&&!appearanceFor(id))
    seen.add(id)
    const moved=r.slice()
    moved[1]=r[1].slice()
    moved[1][1]++
    assert.equal(surveyTone(moved,s),undefined)
    const m={...pathBounds(r[1],.1,s.x,s.z),id,r,s}
    if(r[6]===4||r[6]===6){
      changes.push({id,r,tone})
      continue
    }
    const period=housePeriod(null,m)
    const paint=()=>{
      let palette
      withSeed(hash(m.x,m.z,id),()=>{palette=finishes(m,period,roofColour(r[5]))})
      return palette
    }
    const palette=paint()
    assert.equal(palette.roof,tone)
    changes.push({id,r,tone,paint,palette})
  }
  assert(changes.length,key+' empty page')
  let original
  try{
    delete tonePages[key]
    original=outlook(raw).city
    for(const {paint,tone,palette} of changes){
      if(!paint)continue
      const prior=paint()
      assert.notEqual(prior.roof,tone)
      assert.deepEqual({...prior,roof:tone},palette)
    }
  }finally{tonePages[key]=page}
  for(const k of ['owner','position','index','uv'])assert(same(original[k],tinted[k]),key+' '+k)
  if(expected){
    const stale=Buffer.from(p)
    for(const {id,r,tone} of changes){
      const q=expected.get(id)
      assert(q&&q.key===key&&q.tone===tone)
      if(interior){
        assert.equal(q.raw,r[5])
        assert.equal(q.plan,interiorPlan(r))
        assert.equal(q.shape,interiorShape(p,n,q.first,q.count))
        const [a,b]=q.observations
        assert(a[0]>=18&&a[0]===a[1])
        if(q.reason!=='narrow')assert(b[0]>=18&&b[0]===b[1])
        assert(Math.max(...[0,8,16].map(k=>Math.abs((q.swatch>>k&255)-(tone>>k&255))))>=7)
      }else{
        assert.equal(q.previous,r[5])
        assert.equal(q.plan,structureStamp(r))
        assert.equal(q.stamp,shapeHash(p,n,q.first,q.count))
        assert(q.delta>=12&&q.delta<=42&&q.fraction>=.73&&q.spread<68&&q.change>=8)
        const [red,green,blue]=q.rgb
        assert.equal(roofColour(red<<16|green<<8|blue),tone)
      }
      for(let k=q.first;k<q.first+q.count;k++){
        assert.equal(original.colour[k*4+3]&31,19)
        original.colour.set([tone>>16,tone>>8&255,tone&255],k*4)
        stats.vertices++
      }
      stale[q.first+(interior&&stats.shapes%2?8*n:0)]^=1
      stats.shapes++
    }
    assert(same(original.colour,tinted.colour),key+' unexpected surface change')
    const flags=new Uint8Array(4*n).fill(19)
    finishPackedTones(s.i,s.j,stale,n,size,flags)
    finishPackedTones(s.i,s.j,p,n,size,flags,[{first:0,end:n}])
    finishPackedTones(s.i,s.j,p,n,size+1,flags)
    assert(flags.every(t=>t===19))
  }else{
    let count=0
    for(let i=0;i<original.colour.length;i+=4){
      assert.equal(original.colour[i+3],tinted.colour[i+3])
      const rgb=c=>c[i]<<16|c[i+1]<<8|c[i+2]
      if(rgb(original.colour)===rgb(tinted.colour))continue
      assert.equal(original.colour[i+3]&31,19)
      count++
    }
    assert(count>=changes.length*3)
    stats.vertices+=count
  }
  stats.roofs+=changes.length
  stats.pages++
}
if(expected)assert.equal(expected.size,seen.size)
console.log('Roof colour and unaffected geometry verified',stats)
