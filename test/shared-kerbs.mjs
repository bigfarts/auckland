// Check the compiled asphalt ring, street graph and actual walkway contacts.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {toVilla} from '../src/auckland/archive.js'
import {streetsNear} from '../src/auckland/junctions.js'
import {Stream} from '../src/auckland/stream.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {lanesAcross} from '../src/auckland/streetscape-markings.js'
import {fitSharedKerbs} from '../src/auckland/streetscape-road-fit.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {sealDistance} from '../src/auckland/road-footprint.js'

const file=new URL('../Auckland-data/sheets/6_8.js',import.meta.url)
const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
const original=()=>JSON.parse(raw.subarray(raw.length-raw.readUInt32LE(16)))
const way=617285217,walks=[1561486578,1561486595]
const road=(s,id=way)=>s.r.find(q=>q[0]===id)
const a=original(),c=original()
for(const edit of [
  s=>road(s)[2]++,
  s=>road(s)[3]--,
  s=>road(s,walks[0])[7][0]++,
  s=>road(s,walks[1])[7][1]++,
  s=>road(s,617293022)[7][2]++,
  s=>s.c[0][15][9]++
]){
  const s=original()
  edit(s)
  const snapshot=JSON.stringify([s.r,s.c])
  assert.equal(fitSharedKerbs(s,6,8),false)
  assert.equal(JSON.stringify([s.r,s.c]),snapshot)
}
assert(fitSharedKerbs(c,6,8))
assert(!fitSharedKerbs(c,6,8))
assert.deepEqual(c.r.filter(r=>r[0]!==way),a.r.filter(r=>r[0]!==way))
const {world,get,area}=district()
area(7488,10483,316)
const s=get('6_8')
assert.deepEqual(road(c),road(s))
for(const k of [0,14,15])assert.deepEqual(c.c[0][k],s.c[0][k])
for(const id of walks)assert.deepEqual(road(s,id),road(a,id))
const [id,,width,lanes,flags,,name,p]=road(s)
assert.equal(width,1215)
const layout=lanesAcross(width*.01,lanes,flags,name,id)
assert.equal(layout.count,4)
assert(Math.abs(layout.pitch-3.0375)<.001)
const {nodes}=streetsNear(world,7486,10492,157)
for(let i=0;i<p.length;i+=2){
  const x=s.x+p[i]*.05,z=s.z+p[i+1]*.05
  const n=[...nodes.values()].find(q=>Math.hypot(q.x-x,q.z-z)<.01)
  assert(n&&n.in.length&&n.out.length)
  if(i%6===0){
    assert.deepEqual(p.slice(i,i+2),road(a)[7].slice(i/3,i/3+2))
    assert(n.arms.size>=(i===12?2:3))
  }else assert(n.arms.size===2&&!n.branch&&!n.signal&&!n.stop&&!n.yield)
}
const x=7545.4,z=10545.75,len=Math.hypot(91.2,98.2),tx=-91.2/len,tz=-98.2/len
const frame=(X,Z)=>[(X-x)*tx+(Z-z)*tz,(X-x)*tz-(Z-z)*tx]
const project=(d,n)=>[x+tx*d+tz*n,z+tz*d-tx*n]
for(const d of [20,46,87,114,153]){
  for(const n of [5.4,-6.75])assert(Math.abs(sealDistance(world,...project(d,n)))<.17)
  const centre=world.roadAt(...project(d,-.6),1,r=>r.id===way,true)
  assert(centre&&centre.d<.13)
}

// Compare both mapped paths with the old seal at identical 20 cm spacing.
// The start and finish taper back into the unmeasured neighbouring ways.
const old={at:()=>a}
a.x=s.x
a.z=s.z
const app=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),traffic:{used:false},trains:{},marina:{},
  gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
let before=0,after=0,count=0,checks=0,worst=0
for(const q of world.segments(7486,10492,157)){
  if(!walks.includes(q.id))continue
  const route=[]
  for(let t=.04;t<q.len;t+=.2){
    const X=q.ax+t*q.tx,Z=q.az+t*q.tz
    const [d,n]=frame(X,Z)
    if(d<0||d>173.5||Math.abs(n)>13)continue
    const distance=sealDistance(world,X,Z,4)
    if(distance<0)after++
    if(sealDistance(old,X,Z,4)<0)before++
    if(d>16.5&&d<157)assert(distance>.6,'Mapped path too near asphalt at '+[d,n])
    assert(!trunkInPath(X,Z,X,Z,.42,world))
    count++
    route.push(toVilla(X,Z))
  }
  for(const track of [route,route.slice().reverse()]){
    let previous
    for(const [u,v] of track){
      const y=app.floor(u,v,previous)
      assert(Number.isFinite(y)&&!app.blocked(u,v,y))
      if(previous!=null)worst=Math.max(worst,Math.abs(y-previous))
      previous=y
      checks++
    }
  }
}
assert(count>1490&&before>1430&&after<=65&&worst<.14)
const b=new District(world,7353,10348,270,0,1)
for(const id of [4058467,4110648,-170272490972]){
  const m=world.houses(b.cx,b.cz,146).find(q=>q.id===id)
  const lot=frontagePlan(b,m)
  assert(lot?.paths.some(q=>!q.drive&&Math.hypot(q.ax-lot.f.door.x,q.az-lot.f.door.z)<.16))
}
const drives=accessPaths(b,10).filter(q=>{
  if(!q.drive||q.joined)return false
  const [d,n]=frame(q.bx,q.bz)
  return Math.abs(n)<12&&d> -10&&d<184
})
assert.equal(drives.length,5)
for(const q of drives)assert(sealDistance(world,q.bx,q.bz)<-.1)
console.log({count,before,after,checks,worst,drives:drives.length})
