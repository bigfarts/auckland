// node test/station-arrival.mjs
// A 2D street link, a rail destination and someone already on the
// platform can legitimately need different levels at the same point.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {trainStations,stations,groundPoint} from '../src/auckland/station-index.js'
import {connections} from '../src/auckland/station-routes.js'
import {openToStation} from '../src/auckland/station-terrain.js'
import {stationFloor,stationSurface} from '../src/auckland/station-walk.js'

const {world,area}=district()
const scene=Object.assign(Object.create(Stream.prototype),{
  world,traffic:{used:false},trains:{},marina:{},gardenSteps:{at:()=>-Infinity},
  groups:new Map(),obstacles:new Map()
})
function floor(x,z,h=null){
  const [a,b]=toVilla(x,z)
  return scene.floor(a,b,h==null?null:h-home.alt)+home.alt
}
const x=1147.919352,z=-672.44045
area(x,z)
const street=floor(x,z)
assert(Math.abs(street-25.612)<.18,street)
assert(Math.abs(floor(x,z,16.832)-16.832)<1e-5)
for(const h of [16.832,street])for(let i=-12;i<=12;i++)
  assert(Math.abs(floor(x,z+i*.06,h)-h)<.27)
let covered=0,open=0,pins=0
for(const name of ['Waitemata','Karanga-a-Hape','Te Waihorotiu']){
  const [s]=stations.get(name)
  area(s.x,s.z)
  const p=trainStations.find(p=>p.name===s.title+' Station')
  const y=stationFloor(p.x,p.z)
  for(const places of [4,9]){
    const a=+p.x.toFixed(places),b=+p.z.toFixed(places)
    assert(Math.abs(floor(a,b)-y)<.01,p.name)
    pins++
  }
  // Include the projection of the station box under road junctions.
  for(let u=-86;u<87;u+=2.13){
    const [a,b]=groundPoint(s,u,0)
    const ground=world.terrain(a,b),h=stationFloor(a,b)
    if(h==null||h>=ground-2||openToStation(a,b))continue
    assert(floor(a,b)>=ground-1.25,[name,a,b,h,ground,floor(a,b)].join(' '))
    // A rising escalator can overlap the platform in plan.
    const tread=stationFloor(a,b,h)
    assert(Math.abs(floor(a,b,h)-tread)<.01&&tread<ground-1.25,'lower deck')
    covered++
  }
  for(const q of connections)if(q.s===s&&q.surface){
    for(let t=q.cut+.03;t<.99;t+=.03){
      const a=q.x+q.tx*q.span*t,b=q.z+q.tz*q.span*t
      assert(openToStation(a,b))
      assert.equal(stationSurface(world,a,b,null),stationFloor(a,b))
      open++
    }
  }
}
assert(covered>120&&open>65)
console.log({street,covered,open,pins})
