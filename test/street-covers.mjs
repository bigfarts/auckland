// node test/street-covers.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {roadCovers} from '../src/auckland/streetscape-surface.js'

const {world,area}=district(),res=768,ppm=res/124
const pixels=new Uint8Array(res*res*4)
for(let i=0;i<pixels.length;i+=4)pixels[i]=pixels[i+3]=255
function tile(x,z){
  const b=new District(world,Math.floor(x/120)*120,Math.floor(z/120)*120,120,0,1)
  area(b.cx,b.cz,195)
  return b
}
function covers(b,paint=markings(b)){
  const found=[]
  const add=roadCovers(b,pixels,res,paint,(x,z,tx,tz)=>{
    assert(b.covers(x,z))
    assert(Math.abs(Math.hypot(tx,tz)-1)<1e-6)
    assert(sealDistance(world,x,z,1)<-.79)
    found.push([x,z])
  })
  return {found,add}
}
const cases=[
  [-9479.4,5674.4,4],[-8331.55,6600,1],[-1480.2,-11470.65,1],
  [-9377.45,5762.15,1],[-9350.5,5713.45,1],[-9325.2,5831.3,3],
  [-18152.95,-9560.3,2],[-4400.7,-29287.1,1]
]
for(const [x,z,count] of cases){
  const b=tile(x,z),{found,add}=covers(b)
  assert.equal(found.length,count,[x,z].join())
  assert(found.some(p=>p[0]===x&&p[1]===z))
  add(x,z,1,0)
  assert.equal(found.length,count,'inferred duplicate on measured cover')
}
// The Pleasant Road observation lies exactly on a 120 m block seam.
// Its lower neighbour must own neither the hardware nor a nearby replica.
{
  const b=tile(-8331.55,6599),{found,add}=covers(b)
  add(-8331.65,6599,1,0)
  assert.equal(found.length,0)
}
// The full rebate footprint must stay clear of all paint, including the
// far side of a stroke whose centre sample would look like plain asphalt.
const x=-811.318,z=2943.356,b=tile(x,z)
const {add,found}=covers(b,{cuts:[]})
const i=Math.floor((x-b.ox+2)*ppm),j=Math.floor((z-b.oz+2)*ppm)
const k=4*(i+2+res*j)
for(const channel of [0,1,2,3]){
  pixels[k+channel]=255-pixels[k+channel]
  add(x,z,1,0)
  pixels[k+channel]=255-pixels[k+channel]
  assert.equal(found.length,0)
}
add(x,z,1,0)
add(x+.3,z-.2,1,0)
assert.deepEqual(found,[[x,z]])
for(const exclusions of [{cuts:[{x,z}]},{places:[{x,z,kind:'zebra'}]},{markers:[{x,z}]}]){
  const q=covers(b,{cuts:[],...exclusions})
  q.add(x,z,1,0)
  assert.equal(q.found.length,0)
}
console.log('Mapped cover positions, seam ownership, paint, crossings, hydrants and spacing verified')
