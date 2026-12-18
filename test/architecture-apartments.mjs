// Direct skyline and walking workers share the room layout. Exercise
// former ribbon walls across different ages, heights and station precincts.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {hash,pathBounds} from '../src/auckland/world.js'
import {District} from '../src/auckland/batch.js'
import {withSeed} from '../src/mesh.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {roofColour} from '../src/auckland/homes.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {apartmentProfile,apartmentSpan} from '../src/auckland/architecture-apartment-plan.js'
import {upperFloors,podiumHeight} from '../src/auckland/architecture-towerlines.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {completedCampbell,replaceExcavation} from '../src/auckland/architecture-campbell-mass.js'

const key='Auckland-data/skyline.js'
const {skyline}=JSON.parse(gunzipSync(Buffer.from(readFileSync(key,'utf8').split('"')[3],'base64')))
const direct=[]
const mix={},room={},assemblies={}
const checked=new Map([
  [3919586,'panel'],[3919900,'panel'],[3919904,'panel'],
  [3919589,'ribbon'],[3919914,'blades'],[3919590,'blades']
])
function span(e,p,base,h,rows){
  const strip=apartmentSpan(e,p,base,h,rows)
  if(!strip)return
  let start=-e.w*.5
  for(const q of strip.parts){
    assert(Math.abs(q.l-start)<1e-6)
    assert(q.r>q.l+.005&&q.offset>=-1.38&&q.offset<=.258)
    assert(Number.isInteger(q.salt)&&q.salt>=0&&q.salt<=1023)
    assert(Number.isInteger(q.paint)&&q.paint>0)
    if(q.type==='balcony'){
      assert(q.offset<-.39&&q.l>-.5*e.w+.11&&q.r<.5*e.w-.11)
      assert(q.r-q.l>2.34)
    }
    if(p.suite.system==='panel'){
      assert(['window','wall','post'].includes(q.type))
      if(q.type==='window')assert(q.r-q.l<2.053)
    }
    room[q.type]=(room[q.type]||0)+rows*q.columns
    start=q.r
  }
  assert(Math.abs(start-e.w*.5)<1e-6)
}
for(const [i,j,records] of skyline){
  const s={x:i*1200,z:j*1200}
  for(const r of records){
    if(Array.isArray(r[9]))continue
    // The finished UniLodge has its own cladding and entered portal.
    if(r[0]===3972549&&completedCampbell(replaceExcavation(r)))continue
    const m={...pathBounds(r[1],.1,s.x,s.z),id:r[0],s,r}
    const p=apartmentProfile(m,profile(m))
    if(!p.suite)continue
    assert(p.residential&&!p.name&&!p.special)
    assert([3,4,5].includes(p.kind))
    assert(!apartmentProfile({...m,r:Object.assign(r.slice(),{15:false})},profile(m)).suite)
    mix[p.suite.style]=(mix[p.suite.style]||0)+1
    const system=p.suite.system
    if(system)assemblies[system]=(assemblies[system]||0)+1
    if(checked.has(m.id)){
      assert.equal(system,checked.get(m.id))
      checked.delete(m.id)
    }
    direct.push([i,j,[r]])
    const h=podiumHeight(p,r[3]*.1)
    const n=r[7]||Math.max(1,Math.round(h/3.12))
    for(const e of edges(corners(r[1],s)))span(e,p,0,h,n)
    for(const tier of upperFloors(s,p,h,r[10]||[])){
      for(const e of tier.walls)span(e,p,tier.start,tier.h,tier.rows)
    }
  }
}
assert(direct.length>180&&Object.keys(mix).length>=6)
assert(!checked.size&&assemblies.blades>=20&&assemblies.panel>=3&&room.ribbon>0)
assert(room.balcony>1400&&room.window>room.balcony&&room.post>room.window)
const tall=blocks(direct)
const count=tall.position.length/3
assert(tall.position.every(Number.isFinite))
assert(tall.uv.length===2*count&&tall.index.length%3===0&&tall.index.every(x=>x<count))
assert(tall.index.length/3<120000)

const sites=[
  [3918950,615,-453],[-682574975,695,-452],[-876331761,600,-405],
  [-876331760,620,-399],[3922341,638,-366],[3883857,2315,-7978],
  [3883833,2314,-7861],[3687307,-5801,6090],[3957556,3498,7503],
  [3957411,2997,7497],[-1002166259,-8190,-6944],[3962984,-1420,638],
  [3919405,1559,-203],[3919944,1630,-188]
]
if(process.argv.includes('--all')){
  const seen=new Set(sites.map(([id])=>id))
  for(const [i,j,[r]] of direct){
    const box=pathBounds(r[1],.1,i*1200,j*1200)
    if(!seen.has(r[0]))sites.push([r[0],box.x,box.z])
  }
}
const d=district(),tri=[0,0,0],balcony=[0,0,0]
for(const [id,x,z] of sites){
  d.area(x,z,235)
  const m=[...d.world.houses(x,z,52,true)].find(q=>q.id===id)
  assert(m,'Missing '+id)
  const {r,s}=m
  const p=apartmentProfile(m,profile(m))
  assert(p.suite,'No apartment layout for '+id)
  for(let level=0;level<3;level++){
    const ring=corners(r[1],s),walls=edges(ring)
    const b=new District(d.world,x-30,z-30,60,level,1)
    withSeed(hash(m.x,m.z,id),()=>commercial(b,m,ring,walls,r[2]*.1,null,roofColour(r[5])))
    const {parts}=b.finish()
    assert(parts.length)
    for(const q of parts){
      assert(q.p.every(Number.isFinite)&&q.u.every(Number.isFinite))
      assert(q.c.every(v=>(v&0x7c00)!==0x7c00))
      assert(q.i.every(i=>i<q.p.length/3))
      tri[level]+=q.i.length/3
      if(q.id==='balustrade')balcony[level]+=q.i.length/3
    }
  }
}
assert(tri[2]<tri[1]&&tri[1]<tri[0])
assert(balcony.every(n=>n>300))
console.log({skyline:direct.length,styles:mix,assemblies,rooms:room,far:tall.index.length/3,
  sites:sites.length,triangles:tri,glazedPanels:balcony})
