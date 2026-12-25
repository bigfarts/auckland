// Use the same lower-storey ring as the shop mesh and the pedestrian
// clearance. A projection over the footpath must still intercept light
// from above. Vertical coordinates here are NZVD metres.
import {commercialUse} from './architecture-retail-use.js'
import {retailWalk} from './architecture-walk.js'
import {profile} from './architecture-elevation.js'
import {supportedEnvelope} from './architecture-support.js'
import {plateEnvelope,plateRows} from './architecture-plate-plan.js'
import {surveyedEaves} from './architecture-eaves.js'
import {floorCount,canopyLevels} from './architecture-shop-height.js'

export function shopLight(m,region,style){
  const {r,s}=m
  if(r[6]!==4&&!commercialUse(r))return
  if(r[11]?.length)return
  const walk=retailWalk(m,region)
  // Separate survey polygons for very thin projecting covers do not
  // own a shopfront. The adjoining building supplies its own awning.
  if(walk.cover)return {cover:true}
  if(!walk.path||walk.gallery)return
  const p=style??profile(m)
  if(p.hall||p.special)return
  const a=supportedEnvelope(plateEnvelope(surveyedEaves(s,r)))
  const low=r[2]*.1,wall=a[3]*.1
  if(walk.fronts&&!a[10]?.length){
    // The surveyed shop's full wall and roof step back together. Only
    // a slim canopy extends to the original frontage, on measured faces.
    const canopies=[]
    for(const [e,q] of walk.fronts){
      const {h,head}=canopyLevels(q,wall,r[4]*.1)
      const {x,z,u,v,nx,nz}=e,dx=nx*q.depth,dz=nz*q.depth
      canopies.push({path:[x,z,u,v,u+dx,v+dz,x+dx,z+dz],base:low+head,top:low+h})
    }
    return {path:walk.path,canopies}
  }
  // The height of the first storey is a conservative lower bound. A
  // shop on steep ground may reserve a second level above the doors.
  const floors=plateRows(r,floorCount(p,wall,a[7]))
  const underside=walk.arcade?.soffit??low+wall/floors
  if(!(underside>low+1.85))return
  return {path:walk.path,underside}
}
