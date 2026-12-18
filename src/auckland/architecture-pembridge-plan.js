import {entrySpan} from './architecture-entry-span.js'
// NZTM plan coordinates on Symonds Street. U runs towards the city,
// V towards the lower rear drive. Heights are NZVD metres. The surveyed
// building outline includes the open stepped carport at its rear.
export const pembridge=3919973
export const rearCanopy=-1423867438
export const entranceLink=1196036982
export const yaw=.8108164166565239
export const datum=51.159
const x0=1579.9,z0=-160.1
const c=Math.cos(yaw),s=Math.sin(yaw)
export const entrance=8.728
export const pemPoint=(u,v)=>[x0+c*u+s*v,z0-s*u+c*v]
export const pemSide=(x,z)=>(x-x0)*c-(z-z0)*s
export const pemDepth=(x,z)=>(x-x0)*s+(z-z0)*c
// Bed edges in the same UV frame followed by the height of the soil.
export const pemPlanters=[
  [5.586,7.412,-2.879,-2.268,51.698],
  [10.041,11.599,-2.879,-2.268,51.497]
]
const weight=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export const verge=u=>51.027-.049*(u-entrance)

// Restore the continuous upper pavement behind the kerb. A bare-earth
// sample along a bridge includes the lower area below the opening.
export function pembridgeGrade(x,z,h){
  const v=pemDepth(x,z)
  if(v< -7.91||v> -1.91)return h
  const u=pemSide(x,z)
  const support=weight((v+7.91)/1.226)*weight((-1.91-v)/1.193)
  const end=weight((u+11.05)/2.08)*weight((19.62-u)/2.096)
  const y=verge(u)+.009*(v+4.786)
  return h+(y-h)*support*end
}
export function pembridgeLink(route,points){
  if(route.id!==entranceLink)return
  // Normal to the doorway with a small fall across the footbridge.
  entrySpan(route,points,pemPoint,entrance,-4.879,1.093,datum,datum,.903,-3.228,-.011)
}
export function pembridgeOpen(id,x,z,r){
  if(id!==pembridge&&id!==rearCanopy)return false
  const u=pemSide(x,z),v=pemDepth(x,z)
  if(v>21.83+r)return v<43.79-r&&u>.21+r&&u<18.476-r
  return id===pembridge&&Math.abs(u-entrance)<.864-r&&v<1.196-r
}
export function pembridgePaving(g,b){
  if(Math.abs(b.cx-1591)>b.size*.5+42||Math.abs(b.cz+153)>b.size*.5+43)return
  g.save()
  g.transform(c,-s,s,c,x0,z0)
  g.fillStyle='#00c400'
  g.fillRect(-9.533,-7.419,27.049,4.235)
  g.fillStyle='#00edff'
  g.beginPath()
  for(const [u,v] of [[.087,21.58],[16.76,21.58],[18.29,43.89],[.127,43.23]])g.lineTo(u,v)
  g.closePath()
  g.fill()
  g.restore()
}
