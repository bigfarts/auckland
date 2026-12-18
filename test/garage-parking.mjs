// Check ordinary road slots and loading of both sides of a street block.
// A garage without a separate drive still needs its swept opening, even
// where the adjacent tactile takes precedence over its concrete profile.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {streetParking} from '../src/auckland/parking.js'
import {nearSegment} from '../src/auckland/world.js'

const {world,area}=district(),cars=new Set()
const cases=[
  [4104939,11097.6,14705.75], // Freeman Way
  [3735827,-9370.46,8755.96], // Kohu Road
  [-164260714472,431.1,2793.19], // Grange Road
  [3717699,-8648.85,9573.7] // South Titirangi Road
]
let checked=0,nearest=Infinity
for(const [id,x,z] of cases){
  area(x,z,345)
  for(const width of [60,120]){
    for(let i=Math.floor((x-7)/width);i<=Math.floor((x+7)/width);i++){
      for(let j=Math.floor((z-7)/width);j<=Math.floor((z+7)/width);j++){
        const b=new District(world,i*width,j*width,width,0,1)
        const cut=accessPaths(b,7).garageCuts?.find(p=>p.id===id)
        assert(cut,'Missing garage approach '+id)
        streetParking(b)
        for(const [uid,,u,,v] of b.cars){
          const gap=Math.sqrt(nearSegment(u,v,cut.ax,cut.az,cut.bx,cut.bz))-cut.half
          assert(gap>=3.41,'Parking blocks garage '+id+' at '+[u,v])
          cars.add(uid)
          nearest=Math.min(nearest,gap)
          checked++
        }
      }
    }
  }
}
assert(cars.size>4,'Check surrounding parking remains present')
console.log('Garage parking',{checked,retained:cars.size,nearest})
