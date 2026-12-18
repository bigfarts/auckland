// A joined avenue canopy does not imply a forest floor under the kerb
// trees. Match the clipped verge in the ground layer. Do not remove
// woodland at stand boundaries or planted banks beside a stream.
import {vergeCover} from './vegetation-floor.js'
import {woodlandCover} from './vegetation-woodland.js'
import {usableRoad,vergeDepth} from './streetscape-verge.js'

export function maintainedVerge(world,x,z){
  const tile=world.at(x,z)
  if(!tile)return false
  const i=Math.floor((x-tile.x)*.25)+300*Math.floor((z-tile.z)*.25)
  if(tile.zone[i]===5||tile.zone[i]===13)return false
  const m=vergeCover(tile)[i]
  return m<140&&m<woodlandCover(tile)[i]
}

// A 4 m canopy cell can span a tree and the clipped grass on its
// street side. Only suppress incidental undergrowth in the narrow
// strip between the actual kerb and its footway, e.g. Somerfield St
// (LINZ BA32_1000_4311). Banks, gardens, mapped shrubs and dedicated
// roadside planting still have their own rules.
const urban=r=>r.flags&128&&usableRoad(r)
export function streetLawn(world,x,z){
  const a=world.roadAt(x,z,8.53,urban)
  if(!a||Math.abs(a.side)<a.d-.17)return false
  const {road}=a,sign=a.side<0?-1:1
  const edgeX=a.x+road.tz*sign*road.half,edgeZ=a.z-road.tx*sign*road.half
  const depth=vergeDepth(world,edgeX,edgeZ,road,sign)
  if(depth<1.34||a.d-road.half>depth-.668)return false
  const rise=world.terrain(x+.891,z)-world.terrain(x-.891,z)
  const fall=world.terrain(x,z+.891)-world.terrain(x,z-.891)
  return rise*rise+fall*fall<.431*.431
}
