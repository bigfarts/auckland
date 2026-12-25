// One raised vessel in the gap between the barrel roof and Shed 1.
// This is yard equipment, not a second claim on a building outline.
import {annexSite} from './architecture-annex-plan.js'
import {nearSegment} from './world-math.js'

const [x,z]=annexSite.point(30.607,-33.829)
const r=3.365,lip=20.81,peak=20.86,base=3.19,lift=12.12
const path=[]
for(let k=0;k<32;k++){
  const a=k*Math.PI/16
  path.push(x+r*Math.cos(a),z+r*Math.sin(a))
}
export const portBin={x,z,r,lip,peak,base,lift,path,angle:annexSite.axis[2]}

export function binRoom(world){
  if(world.blocked(x,z,4.04))return false
  for(const q of world.segments(x,z,11)){
    if(q.flags&6)continue
    if(nearSegment(x,z,q.ax,q.az,q.bx,q.bz)<(q.half+4.04)**2)return false
  }
  return true
}

// The barrel has a shallow lid and a tapered hopper. The ribs,
// open supports and pressure equipment cast direct shadows.
export function binHeight(px,pz){
  const d=Math.hypot(px-x,pz-z)
  return [lift-3.05+3.05*Math.max(0,d-.43)/(r-.43),peak-(peak-lip)*d/r]
}
