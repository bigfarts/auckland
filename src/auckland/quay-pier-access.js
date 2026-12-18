// Pier 4, west of Te Wharekura. Coordinates are distances across the
// pontoon and out to sea from the Quay Street hinge. Fitted to BA32
// 3503 in the 7.5 cm LINZ survey. Both boarding heights are accessible.
// https://ourauckland.aucklandcouncil.govt.nz/news/2015/11/improved-facilities-for-ferry-users/
import {pathBounds} from './world-math.js'

export const pier4=903724975
export const p4={
  x:1415.05,z:-1530.91,r:.3436,
  hinge:4.332,roller:36.74,shore:3.263,bridge:1.514,
  l:-2.938,rh:3.746,root:21.714,end:50.01,
  head:45.028,rise:39.62,low:1.5,high:1.978,
  axis:.114,half:1.433,mid:.404,width:1.602
}
const c=Math.cos(p4.r),s=Math.sin(p4.r)
export const pierPoint=(u,d)=>[p4.x+u*c+d*s,p4.z+u*s-d*c]
export const pierLocal=(x,z)=>[(x-p4.x)*c+(z-p4.z)*s,(x-p4.x)*s-(z-p4.z)*c]
export const pierPiles=[[-2.63,16.29],[3.57,16.47],[-2.28,22.22],[3.08,22.22],
  [-2.25,49.26],[3.08,49.26],[-2.57,53.69],[3.56,53.97]]
const clamp=t=>Math.max(0,Math.min(1,t))
export function pierDeck(){
  const {l,rh,axis,half,root,end,shore}=p4
  const left=axis-half,right=axis+half
  const ring=[...pierPoint(left,-.43),...pierPoint(left,root),...pierPoint(l,root),
    ...pierPoint(l,end),...pierPoint(rh,end),...pierPoint(rh,root),
    ...pierPoint(right,root),...pierPoint(right,-.43)]
  return {id:pier4,kind:0,y:shore,ring,holes:[],...pathBounds(ring)}
}
export function rampLevel(d){
  const {shore,bridge,hinge,roller}=p4
  return shore+(bridge-shore)*clamp((d-hinge)/(roller-hinge))
}
export function bowLevel(d){
  const {low,high,rise,head}=p4
  return low+(high-low)*clamp((d-rise)/(head-rise))
}
export function pierLevel(x,z){
  const [u,d]=pierLocal(x,z)
  if(d<=p4.roller&&Math.abs(u-p4.axis)<p4.half)return rampLevel(d)
  if(d>=p4.head||Math.abs(u-p4.mid)<p4.width*.5)return bowLevel(d)
  return p4.low
}
export function surveyedPile(x,z){
  if(x<1417||x>1437||z< -1585||z> -1543)return false
  const [u,d]=pierLocal(x,z)
  return Math.abs(u)<4.8&&d>15&&d<56
}

// Rail behind the original western waiting room and public passage.
export const kioskRail=[...pierPoint(1.55,-.122),1428.624,-1526.383]
export function pierBlocked(x,z){
  if(x<1411||x>1437||z< -1581||z> -1523)return false
  const [u,d]=pierLocal(x,z)
  const {axis,half,mid,width,l,rh,root,roller,rise,end,head}=p4
  if(u>1.35&&u<14.48&&Math.abs(d+.122-.034*(u-1.55))<.227)return true
  if(d<-.32||d>end+.3||u<l-.1||u>rh+.1)return false
  if(d<roller+.236&&Math.abs(Math.abs(u-axis)-half)<.335)return true
  if(Math.abs(Math.abs(u-axis)-.976)<.334&&Math.abs(d-2.33)<.377)return true
  if(d<root-.22)return false
  if((d<root+.245&&Math.abs(u-axis)>half)||(d>end-.268&&d<end+.24))return true
  if(d>rise-.24&&d<head+.226){
    const w=Math.abs(u-mid)
    if(Math.abs(w-width*.5)<.267||w>width*.5&&d>head-.238)return true
  }
  for(const [v,e] of pierPiles)if((u-v)**2+(d-e)**2<.296)return true
  return false
}
export const gangwayLights=Array.from({length:8},(_,j)=>{
  const d=6.52+j*4.013
  return [...pierPoint(p4.axis,d),rampLevel(d)+2.462,p4.r]
})
