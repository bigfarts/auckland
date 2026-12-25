// Verify the original house path, the actual drawn cap in both levels
// of detail, and continuous clearance from the steps to the footway.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment,pathBounds} from '../src/auckland/world-math.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {walkEdges,walkEnd,edgeStamp} from '../src/auckland/streetscape-walk-ends.js'
import {walkSignature} from '../src/auckland/streetscape-entrance-walks.js'
import {approachRecords} from '../src/auckland/streetscape-observations.js'
import {accessFinish,finishFor} from '../src/auckland/access-surface.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'
import pages from '../src/auckland/streetscape-walk-end-data.js'

const {world,get,area}=district(),walk=walking(world)
const ids=new Set()
let cm=0,tagged=0,probes=0,worst=0
function lengthDrawn(p,detail){
  let stop
  const g={
    fillRect(x,z,w,h){if(w===2*p.half&&x===-p.half)stop=z+h},
    getTransform(){return {a:1,b:0}}
  }
  for(const f of ['save','restore','transform','beginPath','moveTo','lineTo','setLineDash','stroke'])
    g[f]=()=>{}
  accessFinish(g,p,detail)
  return stop
}
for(const [key,text] of Object.entries(pages))for(const {id,stamp,code} of approachRecords(text)){
  assert(!ids.has(id))
  ids.add(id)
  const s=get(key),r=s.b.find(r=>r[0]===id)
  const {x,z}=pathBounds(r[1],.1,s.x,s.z)
  area(x,z,165)
  const m=[...world.houses(x,z,22)].find(q=>q.r===r)
  const b=new District(world,x-19,z-19,38,0,1)
  const q=frontagePlan(b,m),p=q.foot,end=p.walkEnd
  assert.equal(end,code*.01,id)
  cm+=code-16
  assert(!q.observed&&!p.joined&&!p.observed&&p.gateStation==null&&q.paths.includes(p),id)
  const prior={...p}
  delete prior.walkEnd
  assert.deepEqual(finishFor(prior),finishFor(p),id)
  for(const detail of [true,false]){
    const old=lengthDrawn(prior,detail),now=lengthDrawn(p,detail)
    assert(Math.abs(now-old-(end-.16))<1e-7,id)
    assert(Math.abs(now-Math.hypot(p.bx-p.ax,p.bz-p.az)-end)<1e-7,id)
  }
  const read=patch=>walkEnd(world,{...q,...patch},walkSignature)
  const owner=rows=>read({m:{...m,s:{...s,b:rows}}})
  assert.equal(owner(s.b.slice().reverse()),end,id)
  assert.equal(owner([...s.b,r]),undefined,id)
  assert.equal(owner(s.b.filter(row=>row!==r)),undefined,id)
  assert.equal(read({foot:{...p,bx:p.bx+.04}}),undefined,id)
  assert.equal(read({foot:{...p,gateStation:0}}),undefined,id)
  assert.equal(read({observed:true}),undefined,id)
  assert.equal(read({road:{...q.road,id:q.road.id+1}}),undefined,id)
  const signature=walkSignature(q)
  const edge=[...walkEdges(world,q)].find(({r,line})=>edgeStamp(signature,r,line)===stamp)
  assert(edge,id)
  const {r:road,line}=edge
  if(road.k!==12)tagged++
  assert.notEqual(edgeStamp(signature,road,{...line,ax:line.ax+.1}),stamp,id)
  const route=structuredClone(road.r)
  route[7][0]++
  assert.notEqual(edgeStamp(signature,{...road,r:route},line),stamp,id)

  const L=Math.hypot(p.bx-p.ax,p.bz-p.az),tx=(p.bx-p.ax)/L,tz=(p.bz-p.az)/L
  const point=(v,u=0)=>[p.bx+tx*v+tz*u,p.bz+tz*v-tx*u]
  const dist=(v,u)=>Math.sqrt(nearSegment(...point(v,u),line.ax,line.az,line.bx,line.bz))-line.half
  for(let i=-5;i<=5;i++){
    const u=p.half*i/5
    assert(dist(.16,u)>.1&&dist(end,u)<-.085,id)
    assert(sealDistance(world,...point(end,u),1)>.22,id)
  }
  const step=stepPlan(world,m,q.f),{e}=step,toe=step.depth+step.count*step.run
  const {x:a,z:c}=q.entry,span=Math.hypot(p.bx-a,p.bz-c)
  const test=walk((u,v)=>{
    if(v<toe)return [e.cx+e.nz*step.x+e.nx*v,e.cz-e.nx*step.x+e.nz*v]
    if(v>=toe+span)return point(v-toe-span)
    const t=(v-toe)/span
    return [a+t*(p.bx-a),c+t*(p.bz-c)]
  },toe+span+end)
  assert(!test.blocked&&test.worst<=.204,id)
  probes+=test.probes
  worst=Math.max(worst,test.worst)
}
for(const id of [3700114,3737761,3802166,3908822,4053445,4074095])assert(ids.has(id),id)
for(const id of [4134832,4161545,4131371,4079766,4061257])assert(!ids.has(id),id)
assert.deepEqual([ids.size,tagged,cm],[25,16,3269])
console.log({sites:ids.size,tagged,cm,probes,worst})
