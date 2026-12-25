// node test/domain-apron.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {domainCourt,domainPaint} from '../src/auckland/streetscape-domain-apron.js'
import {within} from '../src/auckland/world.js'
import {deck} from '../src/auckland/airport-finish.js'
import {raster} from '../src/auckland/paving.js'
import {roadPage} from '../src/auckland/outlook-routes.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {courtWire} from '../src/auckland/streetscape-wire-data.js'
import {courts,onCourt,courtPosition} from '../src/auckland/streetscape-courts.js'

const key='21_-6',x=26035.2,z=-6086.4
const {area,get,world}=district(),s=get(key)
area(26052,-6050,145)
assert(domainCourt(s))
for(const change of [
  q=>q.r[73][7][0]++,
  q=>q.r[54][7][0]++,
  q=>q.b.find(r=>r[0]===4265028)[1][2]++,
  q=>q.a[24][2][0]++,
  q=>q.a[3][2][0]++,
  q=>q.a.push([7,'',q.a[24][2]]),
  q=>q.d.push([840,1128,'New address'])
]){
  const q=structuredClone(Object.fromEntries(['b','r','i','j','d','a'].map(k=>[k,s[k]])))
  change(q)
  assert(!domainCourt(q),change.toString())
  domainPaint(null,deck,new District({at:()=>q},26022,-6078,60,0,1))
}

const frames=[],patches=[],lines=[]
class Probe{
  getContext(){return new Proxy(this,{get:(o,k)=>o[k]??(()=>{})})}
  getImageData(x,z,w,h){return {data:new Uint8ClampedArray(w*h*4)}}
  createImageData(w,h){return this.getImageData(0,0,w,h)}
  createLinearGradient(){return {addColorStop(){}}}
  createRadialGradient(){return this.createLinearGradient()}
  getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}}
  measureText(t){return {width:t.length*21}}
  transform(a,b,c,d,p,q){
    if(a===.075&&b===0&&c===0&&d===.075){
      frames.push([p,q])
      this.capture=true
    }
  }
  restore(){this.capture=false}
  beginPath(){this.path=[]}
  moveTo(x,z){if(this.capture===true)this.path.push([x,z])}
  lineTo(x,z){if(this.capture===true)this.path.at(-1).push(x,z)}
  fill(){if(this.capture===true)patches.push([this.fillStyle,this.path[0]])}
  stroke(){if(this.capture===true)lines.push([this.strokeStyle,this.lineWidth,this.path])}
}

const raw=gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
let reference
const saved=globalThis.OffscreenCanvas
try{
  globalThis.OffscreenCanvas=Probe
  for(const [size,level] of [[60,0],[48,1],[120,1],[120,2],[0,0],[0,1]]){
    lines.length=patches.length=frames.length=0
    if(size)raster(new District(world,x+13-size/2,z+30-size/2,size,level,1),96)
    else roadPage(raw,128,!!level)
    assert.deepEqual(frames,[[x-(size?0:s.x),z-(size?0:s.z)]])
    assert.equal(lines.length,1)
    const [ink,width,row]=lines[0]
    assert.equal(ink,size?deck.roadWhite:'#ffed00')
    assert(Math.abs(width*.075-.093)<1e-7)
    assert.equal(row.length,21)
    const locations=[patches.map(p=>p[1]),row]
    reference??=locations
    assert.deepEqual(locations,reference)
    assert.equal(patches[0][0],size?deck.tar:'#d70000')
    assert.equal(patches[1][0],size?'rgb(8,200,243)':'#00cf00')
    assert.equal(patches[2][0],size?'rgb(8,211,243)':'#00cf00')
    assert.equal(patches.length,10)
    for(const [q] of patches.slice(3,7))assert.equal(q,size?deck.tar:'#d70000')
    for(const [q] of patches.slice(7))assert.equal(q,size?deck.concrete:'#00cf00')
  }
}finally{globalThis.OffscreenCanvas=saved}

const [[tar,entry,island,,,,,walk,porch],rules]=reference
for(const p of [[141,277],[222,363],[35,201],[95,591],[112,653],[315,703],[367,777],[296,761]])
  assert(within(tar,...p),p.join(','))
for(const p of [[-49,648],[20,680],[146,46],[253,120],[453,333],[487,717],[457,902]])
  assert(!within(tar,...p),p.join(','))
assert(within(entry,179,762)&&within(island,285,760)&&within(walk,370,407)&&within(porch,258,171))
const pitches=[...courts(world,x+43,z+38,24)]
// Sample every run between the recorded supports including gates.
// Require a hard surface inside the fence without painting the field.
const surround=reference[0].slice(3,7)
const site=courtWire.find(s=>s.hosts.some(h=>h[0]===89384659))
const group=site.hosts.map(([id])=>pitches.find(q=>q.id===id))
const frame={...group[0],x:(group[0].x+group[1].x)/2,z:(group[0].z+group[1].z)/2}
const painted=(u,v)=>{
  const [a,c]=courtPosition(frame,u,v)
  return surround.some(row=>within(row,(a-x)/.075,(c-z)/.075))
}
for(const [axis,d,,,,end] of site.rails){
  const stations=site.rails.filter(r=>r[0]===axis&&r[1]===d).flatMap(r=>r[3])
  const low=Math.min(...stations),high=Math.max(...stations,end??-Infinity)
  for(let i=0;i<=100;i++){
    const t=(low+(high-low)*i/100)*.01
    const check=amount=>axis?painted(t,d*.01+amount):painted(d*.01+amount,t)
    assert(check(0)&&check(-Math.sign(d)*.612))
    assert(!check(Math.sign(d)*.18))
  }
}
assert(!painted(0,0))
const trees=[...correctedTrees(new District(world,x-10,z,80,0,1))]
for(const t of trees)assert(!within(tar,(t.x-x)/.075,(t.z-z)/.075))
for(const [a,b,c,d] of rules)for(let i=0;i<=16;i++){
  const u=a+(c-a)*i/16,v=b+(d-b)*i/16
  const X=x+u*.075,Z=z+v*.075
  assert(within(tar,u,v)&&![entry,island,walk,porch].some(r=>within(r,u,v)),String([u,v]))
  assert(!world.blocked(X,Z,.064),String([u,v]))
  assert(!world.roadAt(X,Z,.18,()=>true))
  assert(!pitches.some(q=>onCourt(q,X,Z)))
}
console.log('Ostend apron, island and 21 dividers agree at both distances')
