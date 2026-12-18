// Reuse the same corrected contours in both the skyline and the walking
// mesh. Preserve tier order so upperFloors() can derive the supporting slab.
import {hallSites} from './architecture-hall-data.js'

export function retailLevels(r){
  const site=hallSites[r[0]]
  if(!site?.patch||r[15]===false)return r
  const next=r.slice(),layers=(r[10]||[]).slice()
  for(const [index,shape] of Object.entries(site.patch))layers[index]=shape
  next[10]=layers.sort((a,b)=>a[0]-b[0])
  if(r[0]===4679330){
    // Replace the old single tall gable with the measured stepped roofs.
    next[4]=next[3]
    next[8]=0
  }
  return next
}
