import {district} from './district.mjs'
import assert from 'node:assert/strict'
import {District} from '../src/auckland/batch.js'
import {roadLayers} from '../src/auckland/paving.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {mergeRise,acrossMerge} from '../src/auckland/streetscape-merge.js'
import {usableRoad} from '../src/auckland/streetscape-verge.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'
const {world,area}=district()
const stream=Object.assign(Object.create(Stream.prototype),{
  world,traffic:{used:false},trains:{},marina:{},mat:{},gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
// All five matches in the December 2026 Auckland sheets. Verify the
// same result when every sector of each neighbourhood is loaded.
const sites=[
    [-12956.9,1073.3,'unmarked',665250363,149824418],
    [-9167.7,-2936.2,'uncontrolled',665025664,149506358],
    [17490.7,27879,'uncontrolled',1049460284,1049460286],
    [1770.9,7286.3,'unmarked',663477287,373848772],
    [8468.8,9931.6,'marked;uncontrolled',665064251,665064252]
]
function test(x,z,note,lane,id){
  area(x,z,200)
  const a=world.roadAt(x,z,3.42,usableRoad,true)
  const q=acrossMerge(world,{x,z,note},a)
  assert.equal(a.road.id,lane)
  assert.equal(q?.road.id,id)
  assert(q.half>a.road.half+1.31)
  assert.equal(acrossMerge(world,{x,z,note:'traffic_signals'},a),undefined)
  assert.equal(acrossMerge(world,{x:x+1,z:z+1,note},a),undefined)
  assert.equal(mergeRise(world,x,z,{road:q.road,t:0,d:0}),undefined)
  const b=new District(world,x-30,z-30,60,0,1)
  const height=(x,z)=>groundAt(b,x,z)
  const {items,kerbs}=roadLayers(b)
  const all=markings(b)
  createKerbs(b,kerbs,new Uint8Array(512*512*4),512,items,accessPaths(b,4),all.cuts,height)
  const part=b.batches.get('tactile')
  const pads=[0,0],slopes=[0,0],rises=[]
  for(let j=0;j<(part?.p.length||0);j+=3){
    const a=b.ox+part.p[j],d=b.oz+part.p[j+2]
    const ax=a-q.x,az=d-q.z,u=ax*q.tx+az*q.tz,v=ax*q.tz-az*q.tx
    if(Math.abs(u-Math.sign(v)*q.half*q.skew)<.72&&Math.abs(Math.abs(v)-q.half)<1.26){
      pads[v>0?0:1]++
      const y=stream.floor(...toVilla(a,d).slice(0,2))+home.alt
      slopes[v>0?0:1]=Math.max(slopes[v>0?0:1],Math.abs(y-part.p[j+1]))
    }
  }
  for(const offset of [-.52,0,.52]){
    const h=q.half
    const n=Math.ceil((2*h+4)/.06)
    let prior,rise=0
    for(let i=0;i<=n;i++){
        const t=-h-2+i/n*(2*h+4)
        const a=q.x+t*(q.tz+q.tx*q.skew)+q.tx*offset
        const d=q.z+t*(-q.tx+q.tz*q.skew)+q.tz*offset
        const y=stream.floor(...toVilla(a,d).slice(0,2),prior??null)
        if(prior!=null)rise=Math.max(rise,Math.abs(prior-y))
        prior=y
    }
    rises.push(+rise.toFixed(4))
  }
  assert(pads.every(p=>p>=6),'missing tactile edges on '+id)
  assert(Math.max(...slopes)<.019,'deck level mismatch on '+id)
  assert(Math.max(...rises)<.034,'missing dropped kerb on '+id)
  console.log(q.road.name||'Drury Bus Interchange',pads,slopes.map(p=>+p.toFixed(4)),rises)
}
for(const a of sites)test(...a)
