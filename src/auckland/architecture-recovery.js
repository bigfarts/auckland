// A sparse supplement to the ordinary roof survey. Keep the source record
// unmodified as colours and accumulated area statistics were derived from
// that version. Reuse this geometry at every near and skyline distance.
import {recovered} from './architecture-recovery-data.js'

const copies=new WeakMap()
export function recoverRoof(r){
  if(r[12]?.length||r[6]!==1&&r[6]!==2)return r
  const shape=r[14]||recovered[r[0]]
  if(!shape)return r
  let copy=copies.get(r)
  if(!copy){
    copy=r.slice()
    copy[3]=shape[0]
    copy[4]=shape[0]+shape[3]
    copy[7]=Math.min(r[7],Math.max(1,Math.floor((shape[0]+.8)/23.8)))
    copy[12]=shape.slice(1)
    copies.set(r,copy)
  }
  return copy
}
