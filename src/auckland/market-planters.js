// The small, separate crowns in BA32_1000_3503 sit in front of the
// terrace. Planter and support dimensions are estimates. One position
// controls each trunk, pot and walking obstacle at every detail level.
import {hash} from './world.js'
import {marketHost} from './architecture-pavilion-data.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {pavilionSurvey} from './architecture-pavilion-plan.js'

export const terraceBearing=19.35*Math.PI/180
const c=Math.cos(terraceBearing),s=Math.sin(terraceBearing)
export function terracePoint(u,v){
  return [1128.3+c*u-s*v,-1480.8+s*u+c*v]
}

// u, v, height above potting soil, crown radius, drift along the rail.
export const terracePots=[
  [-9.39,6.08,2.07,.55,.01],
  [-3.82,5.76,1.74,.94,0],
  [-.14,5.48,2.57,1.13,-.35],
  [9.22,9.94,2.19,.74,-.07]
]
export const soil=.516

export function exactHost(r){
  return r?.[0]===marketHost.r[0]&&structureStamp(r)===marketHost.stamp&&
    r.length===marketHost.r.length&&r.slice(2).every((k,i)=>k===marketHost.r[i+2])
}

export function coveredTerrace(sheet){
  const canopy=sheet.b.find(q=>q[0]===4034185)
  return !!(canopy&&pavilionSurvey(canopy)?.awning)
}

export function* terracePalms(site,r){
  const b=site.block
  if(Math.abs(b.cx-1126)>r+10||Math.abs(b.cz+1473)>r+6)return
  const sheet=site.world.at(1128.3,-1480.8)
  if(!sheet?.b?.some(exactHost)||!coveredTerrace(sheet))return
  for(const [u,v,h,span,lean] of terracePots){
    const [x,z]=terracePoint(u,v)
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const t={x,y:site.elevation(x,z)+soil-.031,z,h,rx:span,rz:span,
      key:hash(x,z,4034183),dx:lean*c,dz:lean*s,form:'nikauYoung',kind:4,
      reference:true,beside:true,deck:true,grate:true,light:8.65}
    site.reserve(t)
    yield t
  }
}
