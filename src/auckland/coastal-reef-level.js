import {levels} from './coastal-reef-survey.js'

// The bare-earth product slopes through the protected tree mould at the
// end of Brett Avenue. The public path still follows that product. Under
// the grate, replace the missing crown and the adjacent shoulder with
// the higher, one-metre LiDAR surface. See scripts/auckland/reef.py.
export const mould={x:2560.715,z:-8270.577,r:.804,y:4.003}

export function nearBrett(x,z){
  return x>2558.5&&x<2566.5&&z> -8279.5&&z< -8262.5
}

// Return an additional walking surface or -Infinity elsewhere. The
// narrowest clear approach is from the west, across the coastal path.
export function reefFloor(x,z){
  if(!nearBrett(x,z))return -Infinity
  const r=Math.hypot(x-mould.x,z-mould.z)
  if(r<=mould.r)return mould.y
  const u=x-2559.5,v=z+8278.5
  const i=Math.max(0,Math.min(5,Math.floor(u))),j=Math.max(0,Math.min(14,Math.floor(v)))
  const a=Math.max(0,Math.min(1,u-i)),c=Math.max(0,Math.min(1,v-j))
  const p=levels[j],q=levels[j+1]
  const h=(p[i]*(1-a)+p[i+1]*a)*(1-c)+(q[i]*(1-a)+q[i+1]*a)*c
  const fade=Math.max(0,-u,u-6,-v,v-15)
  const rim=r-mould.r
  const slope=1.59-1.257*Math.max(0,(mould.x-x)/r)**4
  return Math.max(.01*h-.131-3.7*fade,
    mould.y-rim*(.108+slope*Math.max(0,rim-.242)))
}
