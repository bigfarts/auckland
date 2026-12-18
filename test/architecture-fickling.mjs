import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {groundAt} from '../src/auckland/streetscape-height.js'

const {world,area}=district()
area(486,5740,197)
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:{at(){return -Infinity}}
})

import {fickling,oldFickling} from '../src/auckland/architecture-link-fickling.js'
import {ficklingID,ficklingPoint,centre,gate,hall,wingStep,wingFloor,hallFloor,upperFloor} from '../src/auckland/architecture-link-fickling-plan.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
const m=[...world.houses(486,5740,42,true)].find(m=>m.id===ficklingID)
const skyline=blocks([[0,4,[m.r]]])
assert(skyline.position.every(Number.isFinite))
assert(skyline.index.every(i=>i<skyline.position.length/3))
const key=(x,y,z)=>[x,y,z].map(q=>Math.round(q*32)).join()
const xyz=(p,x=0,z=0)=>{
  const a=new Set()
  for(let i=0;i<p.length;i+=3)a.add(key(x+p[i],p[i+1],z+p[i+2]))
  return a
}
const reference=xyz(skyline.position)
const common=[
  [-3.233,85.931,-6.409],[-6.741,83.688+.0004*6.741,-22.897],
  [8.198,81.6992+.0007*8.198+.0271*45.315,-45.315]
].map(([u,y,v])=>{
  const [x,z]=ficklingPoint(u,v)
  return key(x,y,z)
})
for(const q of common)assert(reference.has(q),'Lost measured roof at '+q)
const counts=[]
for(const level of [0,1,2]){
 const b=new District(world,460,5700,60,level,1)
 fickling(b,m.id)
 const q=b.finish()
 counts.push(q.parts.reduce((s,v)=>s+v.i.length/3,0))
 const current=new Set(q.parts.flatMap(part=>[...xyz(part.p,b.ox,b.oz)]))
 for(const p of common)assert(current.has(p),'Changed roof on walk layer '+level)
 if(!level)for(const word of ['FICKLING CONVENTION CENTRE','MT ROSKILL LIBRARY'])
   assert(q.labels.some(l=>l[0]===word))
 for(const {p,i,u} of q.parts)assert(p.every(Number.isFinite)&&u.every(Number.isFinite)&&i.every(k=>k<p.length/3))
}
counts.push(skyline.index.length/3)
const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/outlook/0_4.js','utf8').split('"')[3],'base64'))
const a=raw.subarray(16+raw.readUInt32LE(8)*14)
const p=a.subarray(8),n=a.readUInt32LE(0),len=a.readUInt32LE(4)
const page=outlook(raw).city
const original=oldFickling(0,4,p,n,len)
if(original){
  const {first,end}=original[0]
  assert(!page.index.some(k=>k>=first&&k<end),'Double-occupied canopy')
  const changed=Uint8Array.from(p)
  changed[first]^=1
  assert(!oldFickling(0,4,changed,n,len),'Do not remove a different building')
}
const active=new Set()
for(const k of page.index){
  const v=k*3
  active.add(key(600+page.position[v]/32,page.position[v+1]/32,5400+page.position[v+2]/32))
}
for(const k of common)assert(active.has(k),'Packed skyline missing '+k)
const walks=[]

const b=new District(world,460,5700,60,0,1)
for(const [name,start,end,w,p,level] of [
 ['upper',7.11,-6.301,.936,(v,dx)=>[centre+dx,v],(u,v)=>v<=gate?upperFloor(u,v):null],
 ['lower',-20.44,-9.371,1.121,(u,dz)=>[u,hall+dz],(u,v)=>u>=-17.751?hallFloor(u):null],
 ['wing',-41.04,-34.497,.332,(v,dx)=>[(wingStep.l+wingStep.r)*.5+dx,v],(u,v)=>v>=wingStep.v?wingFloor(v):null]
]){
 let samples=0,contact=-30,rise=0
 for(const k of [-1,-.56,0,.56,1])for(const back of [false,true]){
  let prior=null
  for(let i=0;i<=355;i++){
   const t=start+(end-start)*(back?355-i:i)/355
   const [u,v]=p(t,k*w),[x,z]=ficklingPoint(u,v),[a,c]=toVilla(x,z)
   const y=app.floor(a,c,prior)
   const h=level(u,v)
   assert(!app.blocked(a,c,prior),'Blocked '+name+' approach '+[u,v])
   samples++
   if(prior!=null)rise=Math.max(rise,Math.abs(y-prior))
   if(h!=null){
    assert(Math.abs(h-home.alt-y)<.002,'Level drift '+[name,u,v])
    contact=Math.max(contact,groundAt(b,x,z)+.132-h)
   }
   prior=y
  }
 }
 assert(contact<=.001,'Approach buried below grade at '+name)
 assert(rise<.181,'Abrupt step at '+name)
 walks.push({name,samples,rise:+rise.toFixed(4)})
}
for(const [u,v,h] of [[centre,-6.64,79.39],[-9.025,hall,75.88],[-3.8,-34.22,78.23]]){
 const [x,z]=toVilla(...ficklingPoint(u,v))
 assert(app.blocked(x,z,h-home.alt),'Closed glazing must block at '+[u,v])
}
console.log('Fickling Convention Centre and Mount Roskill Library',counts,walks)
