// Check the original route, addresses, packed skyline and detailed walking mesh.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {walkingProbe} from './open-paving-probes.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage,dwelling} from '../src/auckland/architecture-front.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {pathBounds} from '../src/auckland/world-math.js'
import {Region} from '../src/auckland/world.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {laneStamp} from '../src/auckland/architecture-plan-stamp.js'
import {passagePages} from '../src/auckland/architecture-passage-data.js'
import {originalStamp,passageOutlook} from '../src/auckland/architecture-renewed.js'
import {readRegistration} from '../src/auckland/architecture-infill.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {outlook} from '../src/auckland/outlook-build.js'
import records from '../scripts/auckland/street-replacements.json' with {type:'json'}

const {get,world,area}=district()
const walk=walkingProbe(world,area)
const read=(folder,key)=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+folder+'/'+key+'.js','utf8').split('"')[3],'base64'))
const sites=new Map(records.map(q=>[q[1][0],q]))
const updated=new Set()
const totals={sites:0,prior:0,now:0,doors:0,before:0,after:0,checks:0,mm:0,rays:0,error:0,centre:0}

// Re-read the sheet with one amended fact. A changed site stays intact,
// including every member when three old plans became four new ones.
function stale(raw,original,old,ways,guard){
  const pos=raw.length-raw.readUInt32LE(16)
  for(const edit of [
    (q,r)=>{r[5]++},
    (q,r)=>{q.d??=[];q.d.push([r[1][0]*.1,r[1][1]*.1,'2B'])},
    q=>{q.r.find(r=>r[0]===guard[0]&&laneStamp(r)===guard[1])[4]|=8},
    (q,r)=>{q.b.push([999999999999,...r.slice(1)])}
  ]){
    const changed=structuredClone(original)
    edit(changed,changed.b.find(r=>r[0]===old.at(-1)))
    const buffer=Buffer.concat([raw.subarray(0,pos),Buffer.from(JSON.stringify(changed))])
    buffer.writeUInt32LE(buffer.length-pos,16)
    const result=unpackSheet(buffer).b
    for(const id of old)assert(result.some(r=>r[0]===id),'Partial retirement '+id)
    for(const id of ways)assert(!result.some(r=>r[0]===-id),'Stale replacement '+id)
  }
}

function crossing(s,old,road){
  const {x,z}=pathBounds(old[1],.1,s.x,s.z)
  area(x,z,180)
  const prior=new Region()
  prior.tiles.set(s.i+'_'+s.j,{i:s.i,j:s.j,x:s.x,z:s.z,b:[old]})
  const pts=road[7]
  let samples=0,inside=0
  const end=[0,pts.length-2].some(k=>prior.blocked(s.x+pts[k]*.05,s.z+pts[k+1]*.05,.5))
  for(let k=2;k<pts.length;k+=2){
    const a=s.x+pts[k-2]*.05,b=s.z+pts[k-1]*.05
    const u=s.x+pts[k]*.05,v=s.z+pts[k+1]*.05,d=Math.hypot(u-a,v-b)
    for(let t=0;t<d;t+=.1){
      const x=a+t/d*(u-a),z=b+t/d*(v-b)
      if(!prior.blocked(x,z,.22))continue
      samples++
      if(prior.blocked(x,z,0))inside++
      assert(!world.blocked(x,z,.22),'Obstructed route '+[old[0],x,z])
    }
  }
  assert(samples)
  totals.centre+=samples
  if(!end&&inside>20)walk.walk(s,old,road,1.2,.12)
}

function meshes(s,r,far,observations){
  const {x,z}=pathBounds(r[1],.1,s.x,s.z)
  area(x,z,115)
  const m=[...world.houses(x,z,.01)].find(m=>m.id===r[0])
  assert(m)
  const height=openingHeight(m,edges(corners(r[1],s)))
  function check(sample,level){
    for(const [a,b,mm] of observations){
      const x=s.x+a+.5,z=s.z+b+.5
      const expected=r[2]*.1+height(x,z)
      let e=Infinity
      sample(x,z,(_,h)=>e=Math.min(e,Math.abs(h-expected)))
      assert(e<.06,'Roof ray '+[r[0],level,x,z,e])
      if(!level){
        assert(world.blocked(x,z,.01))
        totals.rays++
        totals.error+=Math.abs(expected-mm*.001)
      }
    }
  }
  check(far,3)
  for(const level of [0,1,2]){
    const tile=new District(world,m.x-.01,m.z-.01,.02,level,1)
    homes(tile)
    check(districtHeights([tile]),level)
    if(level||!dwelling(r))continue
    const f=frontage(tile,m)
    assert(f?.door,'No frontage '+r[0])
    const {x,z,nx,nz}=f.door
    assert(!world.blocked(x+nx*.37,z+nz*.37,.18),'Blocked entrance '+r[0])
    totals.doors++
  }
}

for(const [key,data] of Object.entries(passagePages)){
  const s=get(key)
  const raw=read('sheets',key)
  const original=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
  const fast=unpackSheet(Buffer.from(raw))
  assert.deepEqual(s.d,original.d)
  const archive=read('outlook',key)
  const [n,size,...groups]=readRegistration(data)
  const off=16+14*archive.readUInt32LE(8),p=archive.subarray(off+8)
  assert.equal(n,archive.readUInt32LE(off))
  assert.equal(size,archive.readUInt32LE(off+4))
  assert.equal(passageOutlook(s.i,s.j,p,n+1,size,null),null)
  const spans=registeredBuildings(s.i,s.j,p,n,size)
  const city=outlook(archive).city
  const used=new Uint8Array(n),index=[]
  for(const i of city.index){
    if(i<n)used[i]=1
    else index.push(i-n)
  }
  const position=Array.from(city.position.subarray(n*3),v=>v/32)
  const far=districtHeights([{ox:s.x+600,oz:s.z+600,batches:[['packed',{p:position,n:[],u:[],i:index}]]}])
  for(const [previous,rows,,guard] of groups){
    const id=previous[0][0]
    const [tile,old,ways,,route,,,,[a,b,c,d],[gap,grade],evidence,points]=sites.get(id)
    sites.delete(id)
    assert.equal(tile,key)
    assert.deepEqual(route,guard.slice(0,2))
    assert.deepEqual(old,previous.map(r=>r[0]))
    assert.deepEqual(ways,rows.map(r=>-r[0]))
    const road=s.r.find(r=>r[0]===guard[0]&&laneStamp(r)===guard[1])
    assert(road?.[6]&&!(road[4]&14)&&grade>=.8)
    if(rows.length)assert(gap>=road[2]*.005-.11&&a>b&&c>d)
    stale(raw,original,old,ways,guard)
    const first=previous[0][2]
    for(const [fid,,start,count,,signature] of previous){
      const record=original.b.find(r=>r[0]===fid)
      assert.equal(originalStamp(record),signature)
      for(const page of [s,fast])assert(!page.b.some(r=>r[0]===fid))
      assert(!used.subarray(start,start+count).includes(1),'Obsolete skyline '+fid)
      if(start!==first||!ways.length)assert.equal(spans.find(q=>q.first===start).r,null)
      p[start]^=1
      const changes=passageOutlook(s.i,s.j,p,n,size,null)||[]
      assert(!changes.some(c=>previous.some(q=>q[2]===c.first)))
      p[start]^=1
      const conflict={first:start,end:start+count}
      assert(!passageOutlook(s.i,s.j,p,n,size,[conflict]).some(c=>c!==conflict&&previous.some(q=>q[2]===c.first)))
    }
    crossing(s,original.b.find(r=>r[0]===id),road)
    const span=spans.find(q=>q.first===first)
    const farRows=span.r?[span.r,...span.parts||[]]:[]
    assert.equal(farRows.length,rows.length)
    for(const [j,r] of rows.entries()){
      assert(!updated.has(r[0]))
      updated.add(r[0])
      const active=s.b.find(q=>q[0]===r[0])
      assert.deepEqual(active,r.slice(0,9))
      assert.deepEqual(fast.b.find(q=>q[0]===r[0]),active)
      for(const k of [0,1,2,3,4,6,7,8])assert.deepEqual(farRows[j][k],r[k])
      const [cells,support,tone,count,mm]=evidence[j]
      assert(cells>=22&&support>=970&&tone>=500&&count>=4&&mm<=540*count)
      totals.checks+=count
      totals.mm+=mm
      meshes(s,active,far,points[j])
    }
    totals.sites++
    totals.before+=c
    totals.after+=d
    totals.prior+=old.length
    totals.now+=rows.length
  }
}
assert.equal(sites.size,0)
assert(totals.error/totals.rays<.32&&totals.mm/totals.checks<300)
assert(totals.before>totals.after*4)
console.log({...totals,...walk.stats()})
