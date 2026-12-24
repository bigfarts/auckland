// Sign the route and the context of the whole replacement. A moved wall,
// a newly mapped driveway or an address on the old lot invalidates it.
// Only the checksum is stored for adjacent objects and street addresses.
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'
import {pathBounds} from './world-math.js'

export function passageStamp(objects,old,incoming,[way,digest]){
  if(!objects.r?.some(r=>r[0]===way&&r[6]&&!(r[4]&14)&&laneStamp(r)===digest))return
  let l=Infinity,t=Infinity,u=-Infinity,v=-Infinity
  for(const r of [...old,...incoming]){
    const {a,b,c,d}=pathBounds(r[1],.1)
    l=Math.min(l,a-1)
    t=Math.min(t,b-1)
    u=Math.max(u,c+1)
    v=Math.max(v,d+1)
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
