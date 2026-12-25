// Sign the route and the context of the whole replacement. A moved wall,
// a newly mapped driveway or an address on the old lot invalidates it.
// Only the checksum is stored for adjacent objects and street addresses.
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'
import {pathBounds} from './world-math.js'

// An upper and lower wing can belong to one continuous mapped house.
// Bind the split to the actual survey row, including the separately
// checked skyline row. It cannot survive a replacement of the plan.
const steps=new WeakMap()
export function bindPassageStep(r,profile){
  steps.set(r,{stamp:structureStamp(r),profile})
}
export function passageStep(r){
  const q=steps.get(r)
  return q&&q.stamp===structureStamp(r)?q.profile:undefined
}

export function passageStamp(objects,old,incoming,[way,digest]){
  if(!objects.r?.some(r=>r[0]===way&&r[6]&&!(r[4]&14)&&laneStamp(r)===digest))return
  return vicinityStamp(objects,[...old,...incoming])
}

// Bind a group to its surrounding buildings, paths and addresses. Keep
// the original one-metre margin for individual street replacements.
export function vicinityStamp(objects,rows,pad=1){
  let l=Infinity,t=Infinity,u=-Infinity,v=-Infinity
  for(const r of rows){
    const {a,b,c,d}=pathBounds(r[1],.1)
    l=Math.min(l,a-pad)
    t=Math.min(t,b-pad)
    u=Math.max(u,c+pad)
    v=Math.max(v,d+pad)
  }
  let h=2166136261
  const add=value=>{h=Math.imul(h^value,16777619)}
  for(const r of objects.b){
    const {a,b,c,d}=pathBounds(r[1],.1)
    if(c<l||a>u||d<t||b>v)continue
    add(r[0])
    add(structureStamp(r))
  }
  for(const r of objects.r){
    const {a,b,c,d}=pathBounds(r[7],.05)
    const margin=r[2]*.005
    if(c+margin<l||a-margin>u||d+margin<t||b-margin>v)continue
    add(r[0])
    add(laneStamp(r))
  }
  for(const r of objects.d||[]){
    if(r[0]<l||r[0]>u||r[1]<t||r[1]>v)continue
    const address=JSON.stringify(r)
    for(let i=0;i<address.length;i++)add(address.charCodeAt(i))
  }
  return h>>>0
}
