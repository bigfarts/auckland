// Validate both 2024 fountain sites against the streamed and packed data.
// These sit outside the museum owner cell, at opposite ends of the north wing.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {museum} from '../src/auckland/architecture-museum.js'
import {wings,wingPoint,landings} from '../src/auckland/architecture-memorial-wings.js'
import {court,blockedCourt} from '../src/auckland/architecture-signature.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {outlook} from '../src/auckland/outlook-build.js'

const {world,area}=district()
area(2479,448,190)
const m=[...world.houses(2479,448,100,true)].find(m=>m.id===4015017)
const outline=corners(m.r[1],m.s),lines=edges(outline)
let samples=0,clearance=Infinity,rise=0
for(const level of [0,1,2]){
  const b=new District(world,2460,480,60,level,1)
  museum(b,m,outline,lines,m.r[2]*.1)
  for(const p of wings){
    assert.equal(b.labels.filter(t=>t[0]===p.title&&t[9]==='incised').length,level<2?1:0)
    for(const [u,v,y] of [[0,3.3,77.45],[1.7,4.8,77.46],[0,5.54,77.37],[0,5.94,77.21]]){
      assert(Math.abs(court(...wingPoint(p,u,v))-y)<.063)
    }
    for(const [u,v] of [[0,1.96],[-2.21,.5],[2.372,.16],[3.86,.2],[7.21,.37]])
      assert(blockedCourt(...wingPoint(p,u,v)))
    // Ascend the steps both frontally and obliquely from the surrounding path.
    for(let j=-20;j<=20;j++){
      const theta=j*.066
      let previous
      for(let i=0;i<70;i++){
        const r=7-i*.062,u=r*Math.sin(theta),v=r*Math.cos(theta)
        const at=wingPoint(p,u,v)
        const y=court(...at),base=groundAt(b,...at)+.132
        assert(!blockedCourt(...at)&&!world.blocked(...at,.23),[p.title,u,v].join(' '))
        if(y!=null)clearance=Math.min(clearance,y-base)
        const h=y??base
        if(i)rise=Math.max(rise,Math.abs(previous-h))
        previous=h
        samples++
      }
    }
  }
  const {parts}=b.finish()
  for(const part of parts)assert(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite))
  for(const p of wings){
    const pool=parts.find(t=>t.id==='cityRill')
    assert(pool)
    const [a,c]=wingPoint(p,0,1.625)
    assert(pool.p.some((x,i,t)=>i%3===0&&Math.hypot(x+2460-a,t[i+2]+480-c,t[i+1]-78.058)<.003))
  }
}
console.log({samples,rise,clearance})
assert(clearance>.012)
assert(rise<.2)
const packed=gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/skyline.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {city:{position,owner}}=outlook(packed,true)
for(const p of wings){
  const marks=[...landings,[2.064,78.286]]
  for(let i=0;i<position.length;i+=3){
    const x=position[i],y=position[i+1],z=position[i+2]
    if(Math.abs(x-p.x)>7||Math.abs(z-p.z)>7)continue
    for(let j=marks.length-1;j>=0;j--){
      const [r,h]=marks[j],[u,v]=wingPoint(p,0,r)
      if(Math.abs(y-h)>.004||Math.hypot(x-u,z-v)>r*.42)continue
      assert(owner[2*i/3]===41&&owner[2*i/3+1]===8)
      marks.splice(j,1)
    }
  }
  assert.deepEqual(marks,[],p.title)
}
