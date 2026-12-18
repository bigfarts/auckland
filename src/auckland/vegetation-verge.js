// A joined avenue canopy does not imply a forest floor under the kerb
// trees. Match the clipped verge in the ground layer. Do not remove
// woodland at stand boundaries or planted banks beside a stream.
import {vergeCover} from './vegetation-floor.js'
import {woodlandCover} from './vegetation-woodland.js'

export function maintainedVerge(world,x,z){
  const tile=world.at(x,z)
  if(!tile)return false
  const i=Math.floor((x-tile.x)*.25)+300*Math.floor((z-tile.z)*.25)
  if(tile.zone[i]===5||tile.zone[i]===13)return false
  const m=vergeCover(tile)[i]
  return m<140&&m<woodlandCover(tile)[i]
}
