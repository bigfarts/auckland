// node test/rail-yard.mjs
// Check rail seating and dock clearances against the generated data.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {Region} from '../src/auckland/world.js'
import {trackNear,SERVICE} from '../src/auckland/streetscape-track-grade.js'
import {railProfile} from '../src/auckland/streetscape-track.js'
import {yardWagons,wagon,wagonAt} from '../src/auckland/train-yard.js'
import {District} from '../src/auckland/batch.js'
import {cargoIndex} from '../src/auckland/freight.js'

function raw(id){
  const path=new URL('../Auckland-data/'+id+'.js',import.meta.url)
  return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
const world=new Region()
for(const id of ['1_-1','2_-1','2_-2'])world.tiles.set(id,unpackSheet(raw('sheets/'+id)))
const atCargo=cargoIndex(JSON.parse(raw('docks')))
const cars=yardWagons(),block=new District(world,2400,-1200,400,0,2)
assert.equal(cars.length,64)
assert.equal(new Set(cars.map(c=>c.id)).size,3)
assert.equal(cars.reduce((n,c)=>n+c.cargo.length,0),91)
let pathError=0,heightError=0
for(const c of cars){
  const p=(s,r=0)=>[c.x+s*Math.cos(c.yaw)+r*Math.sin(c.yaw),
    c.z-s*Math.sin(c.yaw)+r*Math.cos(c.yaw)]
  for(const t of [-1,1])for(const q of [-1,1]){
    const s=t*c.bogie+.825*q
    const [x,z]=p(s),e=trackNear(world,x,z,.2)
    assert.equal(e.e.id,c.id)
    assert.ok(e.e.mask&SERVICE)
    const at=railProfile(block,e.e,e.t)
    pathError=Math.max(pathError,e.d)
    heightError=Math.max(heightError,Math.abs(c.y+s*Math.sin(c.grade)-at.head))
  }
  let prior=.46-c.half
  for(const load of c.cargo){
    const width=load.full?6.096:3.029
    assert.ok(load.col&&load.x-width>=prior&&load.x+width<=c.half-.46)
    prior=load.x+width
  }
  for(const t of [-1,0,1])for(const q of [-1,0,1]){
    const [x,z]=p(t*(c.half-.5),1.242*q)
    assert.ok(wagonAt(x,z))
    assert.ok(!atCargo(x,z))
  }
  for(const q of [-1,1])assert.ok(!wagonAt(...p(0,1.50*q)),'Leave walking room between rows')
}
assert.ok(pathError<.02&&heightError<.003)
for(const level of [0,1]){
  const b=new District(world,2400,-1200,400,level,2)
  for(const c of cars)wagon(b,c)
  const {parts}=b.finish()
  assert.deepEqual(parts.map(m=>m.id),level?['paint','freight']:['paint'])
  assert.ok(parts.reduce((n,m)=>n+m.i.length/3,0)<(level?18000:104000))
  for(const m of parts){
    assert.ok(m.p.every(Number.isFinite))
    assert.ok(m.u.every(Number.isFinite))
    assert.ok(m.i.every(i=>i<m.p.length/3))
  }
}
console.log(cars.length,'container wagons. Maximum rail errors in metres',
  pathError.toFixed(5),'lateral and',heightError.toFixed(5),'vertical')
