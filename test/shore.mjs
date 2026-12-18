// Exercise real shoreline materials, memory transfer, local-grid
// alignment and a skipped ferry crossing with a pending worker result.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {surfaceAt,toVilla} from '../src/auckland/archive.js'
import {ShoreMap} from '../src/auckland/water-coast.js'
import {ShoreGrid,shorePosts as n,shoreStep,foamCells} from '../src/auckland/water-shore-grid.js'

const {area,world}=district()
const coast=new ShoreMap(),grid=new ShoreGrid(),pending=[]
coast.worker={postMessage(packet,transfer){pending.push(structuredClone(packet,{transfer}))}}
function request(x,z){
  area(x,z,580)
  coast.move(world,x,z)
}
function deliver(){
  const {x,z,bed,types,exposed,areas,outer}=pending.shift()
  const pixels=grid.draw({bed,types,exposed,areas,outer})
  assert.ok(pixels)
  const data={x,z,pixels,bed,types,exposed,active:grid.active}
  return coast.complete(structuredClone(data,{transfer:[bed.buffer,types.buffer,pixels.buffer]}))
}

let posts=0
function sample(x,z){
  // Read a post in the native survey frame.
  const step=shoreStep(coast.patch.w)
  const u=Math.round((x-coast.x)/step),v=Math.round((z-coast.z)/step)
  const i=(n-1)/2+u,j=(n-1)/2+v
  const offset=4*(i+j*n),data=coast.texture.image.data
  const depth=(data[offset]-128)/64
  const distance=(data[offset+1]/255)**2*256-8
  const sand=data[offset+2]/255,energy=coast.patch.w?1:data[offset+3]/255
  const a=coast.x+step*u,c=coast.z+step*v
  const expected=.271-.132-surfaceAt(world.at(a,c),a,c)
  if(Math.abs(expected)<1.98)assert.ok(Math.abs(expected-depth)<.008)
  const [x0,z0]=toVilla(a,c),patch=coast.patch
  const du=(x0-patch.x)*patch.z,dv=(z0-patch.y)*patch.z
  assert.ok(Math.abs((du*.92407737+dv*.38220545+.5)*n-i-.5)<.0001)
  assert.ok(Math.abs((dv*.92407737-du*.38220545+.5)*n-j-.5)<.0001)
  posts++
  return {depth,distance,sand,energy}
}
request(2408,-7685)
assert.equal(deliver(),true)
assert.equal(coast.active,true)
const dry=sample(2398,-7685),splash=sample(2412,-7685),bay=sample(2448,-7685)
assert.ok(dry.depth<0&&dry.distance<0)
assert.ok(splash.sand>.89&&splash.energy>.25&&splash.energy<.62)
assert.ok(splash.depth>0&&splash.depth<.18)
assert.ok(bay.depth>1&&bay.distance>30)
request(2408,-7683)
assert.equal(pending.length,0)
request(2408,-7605)
assert.ok(deliver())
assert.deepEqual(sample(2412,-7685),splash)
request(-25579,9945)
assert.equal(coast.patch.z,0)
assert.ok(deliver())
assert.equal(coast.patch.w,1)
assert.equal(coast.active,true)
for(const x of [-25595,-25608,-25625,-25645,-25680]){
  const surf=sample(x,9945)
  assert.ok(surf.energy>.92&&surf.distance>0&&surf.depth>0)
}
// On exposed beaches a second distance field fits in the alpha
// channel. Compare the measured Piha waterline with a post 660 m
// north of the patch centre, well outside the main 3 m grid.
{
  const n2=(n-1)/2,step=shoreStep(true)*2
  const at=(i,j)=>coast.texture.image.data[(i+j*n)*4+3]
  const j=n2-110
  let marks=0
  for(let i=80;i<258;i++){
    const x=coast.x+(i-n2)*step,z=coast.z+(j-n2)*step
    const sheet=world.at(x,z)
    if(!sheet||sheet!==world.at(x+step,z))continue
    if(surfaceAt(sheet,x,z)>.139||surfaceAt(sheet,x+step,z)<=.139)continue
    assert.ok(at(i,j)<=step+1)
    assert.equal(at(i+1,j),0)
    marks++
  }
  assert.ok(marks>=1)
  // Unsurveyed cells are not a source of phantom breakers.
  const flags=new Uint8Array(n*n).fill(0)
  for(let j=0;j<n;j++)flags.fill(1,j*n,j*n+170)
  const bed=coast.bed,types=coast.types
  const px=grid.draw({bed,types,areas:[],exposed:true,outer:flags})
  assert.ok(px[4*(n2*n+176)+3]>=240)
}
// Flying offshore, hold the distant surf after the near tile no
// longer intersects a beach. The water is deep at the camera.
area(-26213,10023,992)
coast.move(world,-26213,10023)
assert.equal(pending.length,1)
assert.ok(pending[0].outer)
assert.ok(deliver())
assert.ok(coast.active&&coast.patch.w===1)
assert.ok(sample(-26213,10023).distance>240)
// A long map jump while the previous coastline is still in the queue.
request(7333,-902)
request(-167,-3324)
assert.equal(deliver(),false)
assert.ok(deliver())
assert.equal(coast.patch.w,0)
assert.equal(coast.active,false)
const bank=sample(-174,-3324)
assert.ok(bank.sand<.156&&bank.energy<.334)
// The full surf shader should be dormant around downtown piers.
request(1491,-1520)
assert.ok(deliver())
assert.equal(coast.active,false)
assert.ok(sample(1504,-1540).energy<.1)
request(1100,317)
assert.equal(coast.patch.z,0)
assert.equal(pending.length,0)
coast.move(world,Infinity,NaN)
assert.equal(pending.length,0)
const foam=foamCells(128)
assert.equal(foam.length,128*128*4)
assert.deepEqual(foamCells(128),foam)
console.log(posts,'coastal posts, stale response discarded, foam repeats deterministically.')
