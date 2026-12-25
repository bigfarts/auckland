// Along the south side of Customs Street West the 2024 ground model
// interpolates towards an upper terrace across the public footway.
// Preserve the terrace and the camber on the far half of the road.
import {datum,nativeGrid} from './contours.js'
import {identitySite} from './architecture-identity.js'
import {laneStamp} from './architecture-plan-stamp.js'

const length=Math.hypot(40.8,14.3),u=40.8/length,v=14.3/length
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)

export function customsHeight(i,j,h){
  const x=i-256.6,z=j-1089.6
  const s=x*u+z*v,d=z*u-x*v
  if(s< -5||s>34||d< -12||d>9)return h
  // Fit to 71 class-2 returns on the sidewalk, checked against the
  // independently observed road profile in BA32_3504.
  const target=5.198-.040*s
  if(h<=target)return h
  const a=ease((s+5)/5)*ease((34-s)/6)*ease((d+12)/11)*ease((9-d)/4)
  return h+(target-h)*a
}

export function customsGrade(objects,mesh){
  const r=objects.b.find(q=>q[0]===-450283392)
  if(!r||!identitySite(r))return
  const path=objects.r.find(q=>q[0]===1308984627)
  if(!path||laneStamp(path)!==2377503510)return
  // Change the same posts the renderer and the walker will sample. Leave
  // the shared raw sheet intact as it is the basis for residual decoding.
  if(!mesh){objects.customs=true;return}
  const native=nativeGrid(mesh),step=native?1:2,width=1200/step+1
  for(let j=1072;j<=1116;j+=step)for(let i=244;i<=296;i+=step){
    const k=(j*width+i)/step,h=native?mesh[k]/64+datum:mesh[k]
    const y=customsHeight(i,j,h)
    mesh[k]=native?Math.round((y-datum)*64):y
  }
}
