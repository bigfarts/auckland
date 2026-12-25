import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {pathBounds,within} from '../src/auckland/world.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {podiumAdditions,podiumAddition} from '../src/auckland/architecture-podium-additions.js'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {unpackSheet} from '../src/auckland/archive.js'

const read=f=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+f+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {world,get,area}=district(),s=get('1_-2'),coarse=unpackSheet(read('sheets/1_-2'))
const sky=JSON.parse(read('skyline')).skyline.find(a=>a[0]===1&&a[1]===-2)[2]
const before=structuredClone(sky)
const rows=surveyBuildings(1,-2,sky)
const stats={wings:0,probes:0,roofs:0,near:0,far:0}
assert.equal(rows.length,before.length+2)
assert.equal(new Set(rows.map(r=>r[0])).size,rows.length)
assert.deepEqual(rows.find(r=>r[0]===3973249),before.find(r=>r[0]===3973249))
const conflict=structuredClone(before)
conflict.push([123,[2610,11000,2611,11001,2639,11000,2623,10991],48,49,49,0,1,1,1])
assert(!surveyBuildings(1,-2,conflict).some(podiumAddition))
const stale=structuredClone(before)
stale.find(r=>r[0]===3973249)[1][0]++
assert(!surveyBuildings(1,-2,stale).some(podiumAddition))
area(1475,-1290,125)
for(const {r:source,stamp} of podiumAdditions){
  const id=source[0],r=s.b.find(q=>q[0]===id),m={...pathBounds(source[1],.1,s.x,s.z),id,r,s}
  assert.deepEqual(r,source)
  assert.deepEqual(rows.find(r=>r[0]===id),source)
  assert.deepEqual(coarse.b.find(r=>r[0]===id),source)
  assert.equal(structureStamp(r),stamp)
  const ring=corners(r[1],s),lines=edges(ring)
  assert.equal(ring.length,5)
  const site=podiumAddition(r)
  assert.equal(site.host,3973249)
  let height=-Infinity,count=0
  for(let x=m.a+.041;x<m.c;x+=.25)for(let z=m.b+.032;z<m.d;z+=.25){
    if(!within(r[1],x-s.x,z-s.z,.1))continue
    assert(world.blocked(x,z,.01))
    for(const q of world.houses(x,z,.01,true)){
      if(q.id===id)continue
      assert(!within(q.r[1],x-q.s.x,z-q.s.z,.1),'Overlapping '+q.id)
    }
    count++
    height=Math.max(height,world.terrain(x,z))
  }
  assert(count>2000)
  assert(height<(r[2]+r[3])*.1,'Exposed terrain on '+id)
  stats.probes+=count
  const peak=.1*(r[2]+Math.max(r[4],...r[10].map(q=>q[0])))
  const city=blocks([[1,-2,[r]]])
  assert(Math.abs(Math.max(...city.position.filter((v,k)=>k%3===1))-peak)<.001)
  stats.far+=city.position.length/3
  for(const level of [0,1,2]){
    const batch=new District(world,m.x-.01,m.z-.01,.02,level,1)
    homes(batch)
    const packet=batch.finish()
    assert(!packet.labels.length&&!packet.solids.length)
    const roof=packet.parts.find(q=>q.id==='roof'),pane=packet.parts.find(q=>q.id==='urbanGlass')
    assert(pane.p.length>30)
    assert(Math.abs(Math.max(...roof.p.filter((v,k)=>k%3===1))-peak)<.001)
    assert(packet.parts.every(q=>q.p.every(Number.isFinite)))
    if(!level)stats.near+=packet.parts.reduce((a,p)=>a+p.p.length/3,0)
    const e=lines[0]
    for(const {p,i} of packet.parts){
      // The upper plate can touch the joint. No duplicate vertical
      // panel may be drawn along the shared host face.
      for(let j=0;j<i.length;j+=3){
        const a=[i[j],i[j+1],i[j+2]]
        if(!a.every(k=>Math.abs((p[k*3]+batch.ox-e.cx)*e.nx+(p[k*3+2]+batch.oz-e.cz)*e.nz)<.001))continue
        const y=a.map(k=>p[k*3+1])
        assert(Math.max(...y)-Math.min(...y)<.1)
      }
    }
    stats.roofs++
  }
  stats.wings++
}
console.log(stats)
