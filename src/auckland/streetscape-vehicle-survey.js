// NZTM2000, same 1,200 m sheets as the building and road survey.
// A change to the shell, road, street frame, gate or inferred approach
// invalidates its observation instead of transferring it to another lot.
import {approachReader} from './streetscape-observations.js'
import {structureStamp,laneStamp} from './architecture-plan-stamp.js'
import paving from './streetscape-side-paving.js'
import gardens from './streetscape-side-gardens.js'
import records from './streetscape-vehicle-data.js'

export function crossingStamp(q){
  const {m,road:r,drive:p,lot}=q
  let h=structureStamp(m.r)
  const add=n=>{h=Math.imul(h^n,16777619)}
  add(m.id)
  add(r.id)
  add(laneStamp(r.r))
  add(p?.side?2:p?1:0)
  for(const v of [q.x,q.z,q.nx,q.nz,q.rim,q.depth,lot?.left,lot?.right,
    p?.ax,p?.az,p?.half,p?.t])add(Math.round(v*100))
  return h>>>0
}

// The 16-bit reading is a 3-bit action, 2-bit paving tone, 3-bit
// length above 5 m in 20 cm steps and a signed eighth-metre station.
export const crossingKinds=['','grass','tone','pad','lane','align','pave']
export function reading(code){
  return {kind:crossingKinds[code>>>13],tone:code>>>11&3,
    length:5+(code>>>8&7)*.2,t:(code<<24>>24)*.125}
}

export const vehicleReading=approachReader(records)
export function crossingObservation(q){
  const pick=vehicleReading(q.m)
  if(pick&&pick.stamp===crossingStamp(q))return pick.code
  // Secondary evidence only for unrecorded, synthetic parking strips.
  // Keep even a stale primary reading out of this pass.
  if(!pick&&q.drive?.side&&q.foot&&!q.foot.observed&&!q.drive.fullPaving){
    const record=gardens.get(q.m.id)
    if(record&&record[0]===crossingStamp(q))return 1<<13
    const surface=paving.get(q.m.id)
    if(surface&&surface[0]===crossingStamp(q))return 6<<13|surface[2]<<11
  }
}
