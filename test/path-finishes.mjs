import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {sealedPath,bitumenPath} from '../src/auckland/streetscape-path-finish.js'
import {concreteRun} from '../src/auckland/streetscape-concrete.js'

const {world,area}=district()
// Probe the original way, including an arterial shared path, a city
// footway, and the two concrete footpaths beside Prospect Terrace.
const examples=[
  [1164.2,2323.075,4828459,10,true],
  [9.925,-667.3,495478542,11,true],
  [3428.125,-909.875,294268757,11,true],
  [1576.625,-658.575,8096897,12,true],
  [-8698.95,5815.575,28741287,12,true],
  [-43.75,-4471.375,27350714,12,true],
  [9450.65,224.475,103934263,13,true],
  [2947.7,-4957.05,24161200,15,true],
  [-4012.725,-205,1306747420,12,false]
]
for(const [x,z,id,k,expected] of examples){
  area(x,z,90)
  const {road}=world.roadAt(x,z,.5,r=>r.id===id,true)
  assert.equal(road.k,k,String(id))
  assert.equal(sealedPath(id,k,road.flags),expected,String(id))
  // Changed tags in a repacked sheet must take priority.
  for(const extra of [2,4,1024,2048,3072])assert.equal(sealedPath(id,k,road.flags|extra),false)
  for(const type of [7,9,14,16,17,21])assert.equal(sealedPath(id,type,road.flags),false)
}
area(13503,37873,120)
for(const id of [1225794215,1225794217]){
  const road=[...world.segments(13503,37873,25)].find(r=>r.id===id)
  assert.ok(road)
  assert.equal(road.flags>>10&3,1)
  assert.equal(sealedPath(id,road.k,road.flags),false)
}
// The scoring pass may traverse the two materials in the same strip.
// A concrete saw cut must never leave a bright line through asphalt.
const n=128,pixels=new Uint8Array(n*n*4)
const seal=bitumenPath.slice(1).match(/../g).map(v=>parseInt(v,16))
for(let i=0;i<n*n;i++)pixels.set([...(i%n<n/2?seal:[0,255,0]),255],4*i)
concreteRun({size:4,ox:0,oz:0},pixels,n)(-1,2,5,2,0,2,1.56,8096897)
let concrete=0
for(let i=0;i<n*n;i++){
  if(i%n<n/2)assert.equal(pixels[4*i],0)
  else if(pixels[4*i])concrete++
}
assert(concrete>100)
console.log('Path materials',examples.length+2,'ways,',concrete,'concrete texels')
