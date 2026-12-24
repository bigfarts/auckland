// Retire only an unchanged default whose entire former pad is now at
// ground level. Keep later roofs, named buildings and changed accesses.
import {pavingPlans} from './architecture-paving-data.js'
import {laneFallback,laneStamp,structureStamp} from './architecture-plan-stamp.js'

export function padStamp(a){
  const [kind,,path]=a
  if(kind!==7||!path?.length||a.length!==3)return
  let h=Math.imul(2166136261^kind,16777619)
  h=Math.imul(h^path.length,16777619)
  for(const v of path)h=Math.imul(h^v,16777619)
  return h>>>0
}

export function openPaving(i,j,objects){
  const page=pavingPlans[i+'_'+j]
  if(!page)return
  for(const [id,stamp,kind,way,digest] of page){
    const index=objects.b.findIndex(r=>r[0]===id)
    if(index<0)continue
    const r=objects.b[index]
    if(!laneFallback(r,kind)||structureStamp(r)!==stamp)continue
    const matched=way?objects.r?.some(q=>q[0]===way&&laneStamp(q)===digest):
      objects.a?.some(q=>padStamp(q)===digest)
    if(matched)objects.b.splice(index,1)
  }
}
