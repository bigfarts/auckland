// Verify left and right corrections in the ordinary road archive and
// check the surviving mapped walks with both the spawn and floor APIs.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {walkingPose} from '../src/auckland/arrival.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {vergeLanes} from '../src/auckland/streetscape-verge.js'
import {noSidewalk,separateSidewalk,taggedSides} from '../src/auckland/streetscape-tags.js'
const {world,area}=district()
const stream=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),traffic:{used:false},trains:{},marina:{},mat:{},
  gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
// Positions along formerly inferred walks on the source side.
const sites=[
  [-1589193822,16469.16,13144.31], [27481472,-8894.69,10021.97],
  [150856115,18853.02,10375.88], [818367368,22896.37,-7656.45],
  [27035003,4029.32,1495.76], [-768282482,13916.47,12287.11],
  [612700208,6083.53,-795.64,128206239],
  [613114611,3702.92,9394.56,117599448],
  [1311202580,3728.88,9456.31,117599448,1011578451]
]
let mapped=0,walks=0
for(const [key,x,z,...paths] of sites){
  area(x,z,181)
  const sign=Math.sign(key),id=Math.abs(key)
  const mark=sign===1?256:512
  assert.equal(noSidewalk(id,sign),!paths.length)
  assert.equal(separateSidewalk(id,sign),!!paths.length)
  const test=[[id,7,750,2,896],[9999999991,7,750,2,896]]
  taggedSides(test)
  taggedSides(test)
  assert.equal(test[0][4],896&~mark)
  assert.equal(test[1][4],896)
  const hit=world.roadAt(x,z,8.1,r=>r.id===id)
  assert(hit&&Math.sign(hit.side)===sign&&!(hit.road.flags&mark),[key,x,z])
  const r=hit.road
  assert(!vergeLanes(r).some(l=>((l.ax-r.ax)*r.tz-(l.az-r.az)*r.tx)*sign>0),key)
  const [u,v]=walkingPose(world,x,z,false,r.name)
  assert(!world.blocked(u,v,.31)&&sealDistance(world,u,v,1)>.21,key)
  assert(Math.hypot(u-x,v-z)<37,key)
  if(!paths.length)continue
  const foot=world.roadAt(x,z,3.6,p=>paths.includes(p.id),true)
  assert(foot&&foot.road.k>=11&&foot.road.k<=13,key)
  assert(((foot.x-hit.x)*r.tz-(foot.z-hit.z)*r.tx)*sign>r.half-.25,key)
  mapped++
  for(const direction of [1,-1]){
    let last=null
    for(let i=0;i<=24;i++){
      const d=foot.road.len*(direction>0?i:24-i)/24
      const x=foot.road.ax+d*foot.road.tx,z=foot.road.az+d*foot.road.tz
      const [X,Z]=toVilla(x,z),h=stream.floor(X,Z,last)
      assert(Number.isFinite(h)&&!stream.blocked(X,Z,last),[key,x,z])
      last=h
      walks++
    }
  }
}
assert.equal(mapped,3)
console.log('Signed sidewalk coverage',{sites:sites.length,mapped,walks})
