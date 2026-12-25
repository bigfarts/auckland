import {highBayWall} from './architecture-high-bay.js'
import {stepTone} from './architecture-colour.js'
import {corners,roof} from './roofs.js'

// Keep both the contour and its recorded height as the identity of the
// equipment layer. Intersect the true planes only at the roof surface.
export function highBayCover(b,m,p,layer,base,colour,fit){
  const {start,h,ring,walls}=layer
  if(!fit||Math.abs(fit.rise-h*10)>.001)return false
  const path=corners(fit.path,m.s)
  if(path.length!==ring.length||ring.some(([x,z],i)=>path[i][0]!==x||path[i][1]!==z))return false
  const far=b.level===3
  if(far)b.mode=19
  const tint=stepTone(m.r,h,colour)
  const skin=roof(b,ring,[],walls,fit.wall,fit.peak,fit.data[2]===1?3:2,tint,b.level===0,'roof',fit.data)
  layer.pitch=skin
  if(far)b.mode=18
  // A gable can cross any edge of an irregular wall. Cut that wall
  // at the same knots as the roof and continue the panel grain across it.
  const y=base+start-.047
  for(const e of walls){
    const cuts=skin.bends(e)
    const at=t=>[e.x+(e.u-e.x)*t,e.z+(e.v-e.z)*t]
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],c=cuts[i]
      const [x,z]=at(a),[u,v]=at(c)
      const left=skin(x,z),right=skin(u,v)
      if(far)b.panel(p.body,10,1,1,[x,y,z],[u,y,v],[u,right,v],[x,left,z])
      else b.at((x+u)*.5,base,(z+v)*.5,e.yaw,()=>{
        highBayWall(b,{w:e.w*(c-a)},p,start,left-base,right-base,a*e.w)
      })
    }
  }
  return true
}
