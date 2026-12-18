import {nativeGrid} from './contours.js'
import {localCuts} from './streetscape-cut.js'
import {nearCut} from './streetscape-retaining.js'
import {nearAlbert,across} from './streetscape-albert-levels.js'

export function groundStep(b){
  return (b.level?2:1)*(nativeGrid(b.region.at(b.cx,b.cz)?.mesh)?1:2)
}
// The worker builds the terrain and details in separate jobs. Evaluate
// the actual supporting triangle at the foot of a pole, including the
// coarser edge shared with adjacent tiles. The continuous grade can
// differ by tens of centimetres around a bridge seat or retaining wall.
export function meshVertex(b,x,z,step){
  if(!b.level&&(x%120===0||z%120===0)){
    if(nearAlbert(x,z)&&Math.abs(across(x,z))<step*1.52)return b.ground(x,z)
    if(nearCut(b.region,x,z,step*1.52))return b.ground(x,z)
    if(x%120===0&&z%(2*step)!==0)return (b.ground(x,z-step)+b.ground(x,z+step))*.5
    if(z%120===0&&x%(2*step)!==0)return (b.ground(x-step,z)+b.ground(x+step,z))*.5
  }
  return b.ground(x,z)
}

export function retainedHeight(b,x,z,step=groundStep(b)){
  if(!nearCut(b.region,x,z,step*1.52))return
  return localCuts(b,x,z,step,(x,z)=>meshVertex(b,x,z,step))
}
export function groundAt(b,x,z){
  const step=groundStep(b)
  if(nearAlbert(x,z)&&Math.abs(across(x,z))<step*1.52)return b.ground(x,z)
  const wall=retainedHeight(b,x,z,step)
  if(wall!==undefined)return wall
  const a=step*Math.floor(x/step),c=step*Math.floor(z/step)
  const t=(x-a)/step,u=(z-c)/step
  const h1=meshVertex(b,a+step,c,step),h2=meshVertex(b,a,c+step,step)
  return t+u<=1?h1*t+h2*u+meshVertex(b,a,c,step)*(1-t-u):
    h1*(1-u)+h2*(1-t)+meshVertex(b,a+step,c+step,step)*(t+u-1)
}
