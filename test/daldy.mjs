// node test/daldy.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {measureSheet} from '../scripts/auckland/mesh-heights.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {registeredBuildings,surveyBuildings} from '../src/auckland/architecture-registration.js'
import {daldyID,daldyPlan,daldySpan,coordinate} from '../src/auckland/architecture-daldy-plan.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {homes} from '../src/auckland/homes.js'
import {District} from '../src/auckland/batch.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {survey} from '../src/auckland/streetscape-survey.js'

const key='0_-2',atlas=district(),{world,get,area}=atlas
const former=new Set([3918943,3918945,3918946,3955061,3955091,3955092])
const original=r=>former.has(r[0])
const file=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=file('sheets/'+key)
const sky=JSON.parse(file('skyline')).skyline.find(([i,j])=>i===0&&j===-2)[2]
const s=get(key)
const now=s.b.find(daldyPlan)
assert(now)
const stamp=structureStamp(now)
const oldLane=new Set([3955062,3954692])
assert(!s.b.some(r=>oldLane.has(r[0])))
assert.equal(stamp,1541688781)
assert.equal(sky.filter(original).length,5)
const wide=surveyBuildings(0,-2,structuredClone(sky))
for(const rows of [s.b,unpackSheet(Buffer.from(raw)).b,wide]){
  assert(!rows.some(original))
  assert.deepEqual(rows.filter(daldyPlan),[now])
}
assert(s.d.some(([x,z,n,name])=>x===398.5&&z===980.8&&n==='30'&&name==='Daldy Street'))

// Amend just one source field. All old plans must then stay in place.
function amended(edit){
  const size=raw.readUInt32LE(16)
  const source=JSON.parse(raw.subarray(-size))
  assert.equal(source.b.filter(original).length,6)
  edit(source)
  const tail=Buffer.from(JSON.stringify(source))
  const data=Buffer.concat([raw.subarray(0,raw.length-size),tail])
  data.writeUInt32LE(tail.length,16)
  return unpackSheet(data)
}
const revised=edit=>amended(edit).b
for(const alter of [
  a=>a.b.find(r=>r[0]===3955091)[7]++,
  a=>a.b.find(r=>r[0]===3918943)[1][0]++,
  a=>a.b.find(r=>r[0]===3918945)[9]='Revised',
  a=>a.r.find(q=>q[0]===1462240623)[7][0]++,
  a=>a.r.find(q=>q[0]===1189579682)[7][1]++
]){
  const rows=revised(alter)
  assert(!rows.some(daldyPlan))
  assert.equal(rows.filter(original).length,6)
  assert.equal(rows.filter(r=>oldLane.has(r[0])).length,2)
}
for(const [id,x,z] of [[3955062,390,930],[3954692,395,890]]){
  const rows=revised(a=>a.d.push([x,z,'1','New address','Auckland Central']))
  assert(rows.some(daldyPlan)&&rows.some(r=>r[0]===id))
  const named=revised(a=>a.b.find(q=>q[0]===id)[9]='New tenant')
  assert(named.some(r=>r[0]===id))
}
assert(revised(a=>a.r.find(q=>q[0]===1505420779)[7][0]++).some(r=>r[0]===3954692))
const direct=structuredClone(sky)
direct.find(r=>r[0]===3918946)[4]++
assert.equal(surveyBuildings(0,-2,direct).filter(original).length,5)
const page=file('outlook/'+key)
const off=16+14*page.readUInt32LE(8)
const n=page.readUInt32LE(off),size=page.readUInt32LE(off+4)
const p=page.subarray(off+8)
assert.deepEqual(daldySpan.slice(0,2),[n,size])
const city=outlook(page).city
for(const [first,count] of daldySpan.slice(2)){
  const lookup=(len=size)=>registeredBuildings(0,-2,p,n,len)?.find(q=>q.first===first)
  assert.deepEqual(lookup(),{first,end:first+count,r:null})
  assert(city.index.every(k=>k<first||k>=first+count))
  p[first]^=1
  assert(!lookup())
  p[first]^=1
  assert(!lookup(size+1))
}

area(396,-1415,205)
// Walk collisions only include solids. Check the fence data sent to
// the streetscape builder independently at each threshold.
const path=[4303,10170,4366,9988,4389,9996]
const prior=q=>q[0]===4&&JSON.stringify(q[3])===JSON.stringify(path)
assert(!s.l.some(prior))
for(const alter of [a=>a.r.find(q=>q[0]===1189579674)[7][1]++,
  a=>a.b.find(r=>r[0]===3918946)[3]++,
  a=>a.l.find(prior)[1]=12,
  a=>a.l.find(prior)[2]='bars']){
  const updated=amended(alter)
  assert(updated.l.some(prior))
  assert.deepEqual(updated.l.filter(q=>!prior(q)),s.l)
}
const fences=survey(new District(world,342,-1460,106,0,2)).lines.filter(l=>l.k===4)
function fenceAt(x,z){
  return fences.some(e=>{
    const u=Math.max(0,Math.min(e.length,(x-e.ax)*e.tx+(z-e.az)*e.tz))
    return Math.hypot(x-e.ax-u*e.tx,z-e.az-u*e.tz)<.31
  })
}
const meshCounts=[]
for(const level of [0,1,2]){
  const block=new District(world,396.24,-1415.36,.02,level,2)
  homes(block)
  const mesh=block.finish()
  const materials=new Set()
  let triangles=0
  for(const q of mesh.parts){
    materials.add(q.id)
    assert(q.p.every(Number.isFinite)&&q.u.every(Number.isFinite))
    assert(q.i.every(k=>k*3<q.p.length))
    triangles+=q.i.length/3
  }
  assert(materials.has('urbanGlass')&&materials.has('brick'))
  assert(triangles>400&&triangles<(level===2?2000:8500))
  meshCounts.push(triangles)
}

// All four OSM entries must resolve to a public walk or lane, with no
// stale solid in front. The separate dock is the service road endpoint.
const access=[
  [39.47,0,404.75,-1439.05,1091817341],[78.68,25.11,433.35,-1402.3,1189579674],
  [39.47,50.22,388.05,-1391.65,1116238529],[0,25.11,359.1,-1428.5,1189579682],
  [62.12,50.22,409.35,-1384.15,1462240623]
]
for(const [u,v,x,z,id] of access){
  const [a,c]=coordinate(u,v)
  assert(Math.hypot(x-a,z-c)<.12)
  const r=world.roadAt(a,c,5,t=>t.id===id,true)
  assert(r&&r.d<4.15)
  assert(Math.abs(world.terrain(a,c)-world.terrain(r.x,r.z))<.3)
  if(id===1462240623)assert(r.d<.1)
  else for(let d=.45;d<r.d+.12;d+=.13){
    const x=a+(r.x-a)*d/r.d,z=c+(r.z-c)*d/r.d
    assert(!world.blocked(x,z)&&!fenceAt(x,z))
  }
}
const through=new Set([1189579682,1189579672,1189579674,1116238529,1462240623,1091817341,1505420779])
let clear=0
for(const s of world.segments(396,-1415,110)){
  if(!through.has(s.id))continue
  for(let u=.36;u<s.len-.3;u+=.24){
    assert(!world.blocked(s.ax+s.tx*u,s.az+s.tz*u,.2),s.id+' at '+u)
    clear++
  }
}
assert(clear>2400)
const stops=world.transport.stops(396,-1415,105)
assert.equal(stops.length,2)
for(const {x,z} of stops)assert(!world.blocked(x,z))
// The old long run cut diagonally across the transfer from the walk
// opposite the Daldy doorway to stop 1072, beyond the path centre.
const bus=stops.find(q=>q.code==1072)
assert(bus)
const walk=world.roadAt(...coordinate(78.68,25.11),5,t=>t.id===1189579674,true)
for(let k=0;k<=72;k++){
  const t=k/72,x=walk.x+(bus.x-walk.x)*t,z=walk.z+(bus.z-walk.z)*t
  assert(!world.blocked(x,z)&&!fenceAt(x,z))
}
assert(world.blocked(398.5,-1419.2))

const probes=[]
for(let u=2;u<79;u+=3)for(let v=2;v<50;v+=3){
  const [x,z]=coordinate(u,v)
  probes.push([Math.floor(x),Math.floor(z+2400)])
}
const [sample]=measureSheet(atlas,[{id:daldyID,key,stamp,probes,interior:probes.length}])
assert(!sample.crowd&&!sample.excluded.length&&sample.wide===probes.length)
const heights=new Set()
let maxJump=0
for(const hits of sample.levels){
  assert(hits.every(y=>Number.isFinite(y)&&y>=33099&&y<=40401))
  heights.add(hits[2])
  maxJump=Math.max(maxJump,Math.max(...hits)-Math.min(...hits))
}
assert.deepEqual(heights,new Set([33100,37200,40400]))
assert(maxJump<=75)
console.log({meshCounts,clear,stops:stops.length,probes:probes.length,maxJump})
