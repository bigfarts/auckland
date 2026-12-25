// Byron Avenue western retail arcade. The registered footprint includes
// the covered public pavement. Local +v points across that pavement.
// Keep the original survey and plant records for registration.
// See scripts/auckland/byron-house.md.
import {plateStamp} from './architecture-plate-plan.js'

const axis=[2073.75706,-7292.00314,-31.92*Math.PI/180]
const [x,z,a]=axis,c=Math.cos(a),s=Math.sin(a)
export const byron={
  axis,
  point:(u,v)=>[x+c*u-s*v,z+s*u+c*v],
  local:(X,Z)=>[(X-x)*c+(Z-z)*s,(Z-z)*c-(X-x)*s],
  base:18.8,terrace:26.107,roof:71.993,parapet:73.027,peak:78.986,
  rise:3.548
}
export function byronOffice(r){
  return r[0]===3788511&&r[9]==='PD Insurance House'&&plateStamp(r)===3346293537
}

// Four equal bays with a shared slope. The end hips at the street are
// glazed. At the inner end the same hips die into the lobby roof.
export const run=9.80166,origin=.323408
export const eave=22.951,crest=25.829,heel=.144,turn=5.528,lip=10.554
export const fall=.588,ridge=crest+heel*fall,valley=(ridge-eave)/fall
export const postDepth=10.041
export const forecourt=[[0,19.419],[5.9,19.551],[10.774,19.368]]
// Low strips below the canopy. Distances across and out, box spans
// and soil heights. The narrow divider is visible only in the photo.
export const byronBeds=[
  [2.324,8.463,3.582,1.777,20.031],
  [7.157,6.628,1.038,2.967,20.058],
  [10.443,4.479,.681,5.969,19.944],
  [17.443,6.725,1.554,2.371,20.063],
  [28.006,6.715,.946,2.743,20.078]
]
export function byronFloor(X,Z,world){
  if(X<x-1||X>x+41||Z<z-22||Z>z+10)return
  const [u,v]=byron.local(X,Z)
  if(u<-.693||u>40.639||v<0||v>forecourt[2][0])return
  if(!world?.at?.(X,Z)?.b?.some(byronOffice))return
  const i=v>forecourt[1][0]?1:0
  const [a,h]=forecourt[i],[t,y]=forecourt[i+1]
  return h+(v-a)/(t-a)*(y-h)
}
export function byronEntry(m,X,Z,r){
  if(!byronOffice(m.r))return false
  const [u,v]=byron.local(X,Z)
  if(v<=r+.08)return false
  for(const [x,z,w,d] of byronBeds){
    const dx=Math.max(0,Math.abs(x-u)-w*.5),dz=Math.max(0,Math.abs(z-v)-d*.5)
    if(dx*dx+dz*dz<=r*r)return false
  }
  const bay=Math.min(4,Math.max(0,Math.round((u-origin)/run)))
  return Math.hypot(origin+bay*run-u,v-postDepth)>r+.149
}
