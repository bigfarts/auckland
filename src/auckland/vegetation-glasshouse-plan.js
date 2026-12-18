// Shared indoor datum and the two principal axes of the glasshouses.
// The site frame is aligned to the measured court, with local +z south.
import {winter,gardenPoint} from './vegetation-courts.js'
export const coolHouse=4015862,hotHouse=4015864
export const northWalk=-1455059094,southWalk=-1455059097
export const slab=65.292
export const hall={x:30.147,z:-.131,half:15.635,radius:5.396,eave:5.162,rise:5.137}
const c=Math.cos(winter.angle),s=Math.sin(winter.angle)
export const hallSide=id=>id===hotHouse?-1:id===coolHouse?1:0
export const walkSide=id=>id===northWalk?-1:id===southWalk?1:0
export function greenhouseFrame(side){
  const [x,z]=gardenPoint(winter,side*hall.x,hall.z)
  return [x,z,winter.angle+side*Math.PI*.5]
}

// A mostly level slab lies beneath each transparent barrel roof. Eliminate
// indoor height spikes in the return, feathering at the portico and around
// external brickwork while preserving the excavated middle of the court.
export function winterFloor(x,z,h){
  const dx=x-winter.x,dz=z-winter.z
  const u=Math.abs(dx*c+dz*s),v=Math.abs(dz*c-dx*s-hall.z)
  const body=Math.max(Math.abs(u-hall.x)-hall.radius,v-hall.half)
  const entry=Math.max(Math.abs(u-24.177)-1.891,v-3.341)
  const edge=Math.min(body,entry)
  if(edge>1.021)return h
  const t=Math.max(0,edge/1.021)
  return slab-.132+(h-(slab-.132))*t*t*(3-2*t)
}

