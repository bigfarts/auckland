// Use the same matched footprint on the main thread and in every worker.
// Apply after the roof and access overlays so a reassigned station canopy,
// detailed return or occupied second level always keeps its own renderer.
import {applyStorage} from './coastal-storage-plan.js'
import {serviceRole} from './architecture-service-plan.js'
import {serviceHeights} from './architecture-service-heights.js'

// The detached block by Wynyard's service lane has separate pedestrian
// and vehicle approaches. Retain its existing frontage calculation for
// this opening and the lane alongside, while rendering a service wall.
export function separateFront(m){
  if(m.id!==-1115395847||m.r[6]!==9)return
  const r=m.r.slice()
  r[6]=1
  return {...m,r}
}

export function applyOutbuilding(r){
  if(r[6]===1&&applyStorage(r))return
  // Puhi Huia Road. The old mapped outline sits under mature trees west
  // of the freestanding public block. 2024 orthophoto and LiDAR returns
  // resolve the four low modules and the separate open apron.
  if(r[0]===-906971178){
    r.length=9
    Object.assign(r,{1:[448,8458,462,8484,555,8434,541,8408],
      2:1411,3:23,4:25,5:0x8c918e,6:9,7:1,8:2})
    return
  }
  if(r[7]!==1||r[3]>44||r[4]>61||r[9]||r[10]?.length||r[11]?.length||r[13]?.length)return
  const role=serviceRole(r[0])
  if(role==='toilets'||role==='service'){
    if(r[6]===1&&r[3]<=39&&r[4]<=(role==='toilets'?54:56))r[6]=9
    const h=serviceHeights.get(r[0])
    const reviewed=!r[12]?.length||r[0]===-339841321||r[0]===-339843396
    if(h&&reviewed&&r[6]===9&&r[2]===h[0]&&r[3]===h[1]&&r[4]===h[2]&&r[8]===2){
      r[3]=h[3]
      r[4]=h[4]
      if(r[4]===r[3])r[8]=0
      // Two surveyed corners followed a tree overhanging the low roof.
      if(r[12])r[12]=null
    }
  }
  if(role==='greenhouse'&&(r[6]===1||r[6]===3||r[6]===6))r[6]=9
  if(r[6]===1&&(role==='garage'||role==='shed')&&r[3]<=36&&r[4]<=51&&r[4]-r[3]<24)r[6]=9
}
