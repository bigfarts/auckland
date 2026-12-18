// Exercise Stream with a contradictory terrain material under a floor.
// The underlying tile can be any of asphalt, grass or paving.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {campbellPoint,stepPoint,campbellFloor,campbellStepFloor} from '../src/auckland/architecture-campbell-plan.js'
import {stationFloor} from '../src/auckland/station-walk.js'
import {district} from './district.mjs'

const {area,world}=district()
const tile={width:1,height:1}
const patch={value:null}
const region=Object.assign(Object.create(Stream.prototype),{
  world,mat:{roadFootprint:{finePaint:{value:{image:tile}},focusPatch:patch}}
})
const mask=(x,z,r,g)=>{
  tile.data=[r,g,0,255]
  patch.value={x,y:z,z:.1}
}
let n=0
function support([x,z],h){
  const feet=toVilla(x,z).slice(0,2),y=h-home.alt
  assert.notEqual(h,null)
  assert(Math.abs(region.floor(...feet,y)-y)<.002,'floor '+[x,z])
  for(const [r,g] of [[255,0],[0,0],[0,255]]){
    mask(x,z,r,g)
    assert.equal(region.surfaceAt(...feet,y),'paving')
    n++
  }
}
area(1380,-410,500)
for(const u of [55.18,55.72,56.26])for(let i=17;i<=124;i++){
  const p=campbellPoint(u,i*.1)
  support(p,campbellFloor(...p))
}
for(const v of [-1.96,-.344,.346,1.96])for(let i=-11;i<=41;i++){
  const p=stepPoint(i*.1,v)
  support(p,campbellStepFloor(...p))
}
const posts=JSON.parse(readFileSync(new URL('../scripts/auckland/station-centres.json',import.meta.url)))
let platforms=0
for(const {px:x,pz:z,y} of Object.values(posts)){
  if(!world.at(x,z))area(x,z,180)
  const h=stationFloor(x,z,y+.76)
  if(h!==null){
    support([x,z],h)
    platforms++
  }
}
assert(platforms>=90)
// Keep the existing exact asphalt and grass thresholds on ordinary ground.
for(const [x,z] of [[3976.6,-26475.95],[-724.7,2401.1],[1992.36,3556.699]]){
  area(x,z,170)
  const feet=toVilla(x,z).slice(0,2)
  assert(world.terrain(x,z)>.1)
  for(const [r,g,want] of [[138,255,'road'],[137,171,'paving'],[0,170,'grass'],[0,0,'grass']]){
    mask(x,z,r,g)
    assert.equal(region.surfaceAt(...feet),want)
    n++
  }
}
console.log({steps:n,platforms})
