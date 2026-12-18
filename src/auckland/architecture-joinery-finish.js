// At a few metres the broad sheen of enamel, an oiled stile and a
// powder-coated aluminium panel are readily distinguishable. The surface
// coordinates follow the grain of the boards rather than world north.
// Keep physical metres on both axes. The integer part above 16 m selects
// the finish and above 8 m separates individual trees and batches.
import * as T from '../../vendor/three/three.module.js'

export const enamel=0,oak=1,alloy=2,cedar=3,ribbed=4,coir=5

export function finishedFace(b,l,r,a,c,z,tint,style,salt=0,x0=0,y0=0){
  const s=16*style+7.5-x0,t=8*(salt&63)+.157-y0
  const uv=[s+l,t+a,s+r,t+a,s+r,t+c,s+l,t+c]
  b.face('joinery',tint,[l,a,z],[r,a,z],[r,c,z],[l,c,z],uv,[.793,.793,.992,.992])
}

export function matting(b,x,y,z,tint,salt){
  const width=.818,height=.368
  const l=x-.409,r=x+.409,a=z-.184,c=z+.184
  const s=16*coir,t=8*(salt&63)
  b.face('joinery',tint,[l,y,c],[r,y,c],[r,y,a],[l,y,a],
    [s,t,s+width,t,s+width,t+height,s,t+height])
}

export function joineryMaterial(){
  const mat=new T.MeshStandardMaterial({vertexColors:true})
  mat.customProgramCacheKey=()=> 'Auckland entrance finishes'
  return mat
}
