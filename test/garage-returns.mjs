// node test/garage-returns.mjs
// Recheck both sides of the sheet boundary and the occupied contour,
// independently of the larger roof projection.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {raw} from './terrace-rays.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {surveyedProjection} from '../src/auckland/architecture-band-plan.js'
import {alignGarages,garageReturns} from '../src/auckland/architecture-garage-returns.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'

const {world,get,area}=district(),walk=walking(world)
const key='-1_-4',s=get(key),id=3835675
const [n,size,record]=garageReturns[key]
const sheet=raw('sheets',key)
const before=JSON.parse(sheet.subarray(-sheet.readUInt32LE(16))).b.find(q=>q[0]===id)
area(-18,-3600,245)
const m=[...world.houses(-22,-3600,8)].find(q=>q.id===id)
assert(m&&m.s===s)
const {r}=m
assert.equal(surveyedProjection(r),record.projection)
assert.deepEqual(r.slice(2,9),[180,24,29,14477277,9,1,2])
const changed=structuredClone(r)
changed[12][2]++
assert.equal(surveyedProjection(changed),undefined)
const stale=(row,roads)=>{
  const candidate=[structuredClone(row)]
  alignGarages(s.i,s.j,candidate,roads)
  assert.deepEqual(candidate,[row])
}
for(const position of [1,2,3,4,6,7,8]){
  const row=structuredClone(before)
  if(position===1)row[1][3]++
  else row[position]++
  stale(row,s.r)
}
stale([...before,'new'],s.r)
for(const [way] of [record.street,record.path]){
  stale(before,s.r.filter(q=>q[0]!==way))
  stale(before,s.r.map(q=>q[0]===way?[...q.slice(0,7),[...q[7],0,0]]:q))
}

const archive=raw('outlook',key)
const offset=16+14*archive.readUInt32LE(8)
const p=archive.subarray(offset+8)
const lookup=()=>registeredBuildings(s.i,s.j,p,n,size,null)?.find(q=>q.r?.[0]===id)
const far=lookup(),[start,count]=record.span
assert(far&&far.first===start&&far.end===start+count)
assert.deepEqual(far.r[1],r[1])
assert.deepEqual(far.r[12],r[12])
assert.equal(surveyedProjection(far.r),record.projection)
p[start]^=1
assert(!lookup())
p[start]^=1
const {city}=outlook(archive),indices=[]
for(const k of city.index){
  assert(k<start||k>=start+count)
  if(k>=n)indices.push(k-n)
}
const positions=Array.from(city.position.subarray(3*n),v=>v/32)
const skyline=districtHeights([{ox:s.x+600,oz:s.z+600,
  batches:[['packed',{p:positions,i:indices,n:[],u:[]}]]}])

// First building returns on flight 2241. Reserve this strip for checking
// the pitch. The wall estimate uses both strips.
const controls=[[-1.921,-2.016,20.517],[-.886,-2.046,20.759],[-.755,-3.033,20.805],
  [-1.039,-4.731,20.742],[.747,-2.043,20.514],[.418,-4.067,20.61],[.784,-5.427,20.52],
  [-1.876,-5.402,20.541],[-1.445,-4.884,20.633],[-.707,-4.355,20.845],
  [.307,-4.111,20.678],[.514,-3.574,20.579],[.735,-2.975,20.523]]
const at=(u,d)=>[-17.69041422+d*.99482266-u*.10162616,-3600+u*.99482266+d*.10162616]
const old=openingHeight({...m,r:before},edges(corners(before[1],s)))
let probes=0,rise=0,previous=0,total=0
for(const [u,d,h] of controls)previous+=Math.abs(before[2]*.1+old(...at(u,d))-h)
for(const level of [0,1,2,3]){
  const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
  if(level<3)homes(b)
  const sample=level===3?skyline:districtHeights([b])
  const top=(u,d)=>{
    let h=-Infinity
    sample(...at(u,d),(_,v)=>h=Math.max(h,v))
    return h
  }
  let error=0
  for(const [u,d,h] of controls)error+=Math.abs(top(u,d)-h)
  assert(error<.073*controls.length&&error<previous*.23,[level,error,previous])
  total+=error
  for(const [u,d] of [[-2.68,-3.1],[1.57,-3.1],[-.71,-1.2],[-.32,-7.1]]){
    assert(!world.blocked(...at(u,d),.09,q=>q.id===id))
    assert(top(u,d)>20.1&&top(u,d)<21.15,'missing drip '+[level,u,d])
  }
  if(level>1)continue
  const f=frontage(b,m),route=frontagePlan(b,m)
  assert(f.garage&&!f.door&&f.garage.w>2.35&&f.garage.nx>.98)
  assert(route.drive?.drive&&route.paths.some(q=>q===route.drive))
}
const trace=(point,distance)=>{
  const result=walk(point,distance)
  assert(!result.blocked&&result.worst<.11)
  probes+=result.probes
  rise=Math.max(rise,result.worst)
}
for(const d of [-.61,-.44,-.27,-.09,0,.22,.43,.61])
  trace((_,v)=>at(v-5.7,d),11)
for(const u of [-1.78,-1.23,-.63,-.14,.4])
  trace((_,v)=>at(u,v-1.78),5.3)
console.log({probes,rise,before:previous/controls.length,after:total/(4*controls.length)})
