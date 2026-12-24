// Retire only an unchanged default whose entire former pad is now at
// ground level. Keep later roofs, named buildings and changed accesses.
import {within} from './world-math.js'
import {groundPlans} from './architecture-ground-data.js'
import {pavingPlans} from './architecture-paving-data.js'
import {laneFallback,laneStamp,structureStamp} from './architecture-plan-stamp.js'

export function surfaceStamp(a,source){
  const [kind,,path]=a
  if(kind!==source||!path?.length||a.length!==3)return
  let h=Math.imul(2166136261^kind,16777619)
  h=Math.imul(h^path.length,16777619)
  for(const v of path)h=Math.imul(h^v,16777619)
  return h>>>0
}

export function padStamp(a){return surfaceStamp(a,7)}

export function openPaving(i,j,objects){
  open(objects,pavingPlans[i+'_'+j])
}

// The later review used the footprint inventory after the replacement
// sites and their standalone additions. Keep that inventory intact until
// those checks have run, then require the reviewed route or open area.
export function openGround(i,j,objects){
  open(objects,groundPlans[i+'_'+j])
}

function open(objects,page){
  if(!page)return
  for(const [id,stamp,kind,way,digest,source=7] of page){
    const index=objects.b.findIndex(r=>r[0]===id)
    if(index<0)continue
    const r=objects.b[index]
    if(!laneFallback(r,kind)||structureStamp(r)!==stamp)continue
    if(objects.d?.some(([x,z])=>within(r[1],x,z,.1)))continue
    const matched=way?objects.r?.some(q=>q[0]===way&&laneStamp(q)===digest):
      objects.a?.some(q=>surfaceStamp(q,source)===digest)
    if(matched)objects.b.splice(index,1)
  }
}
