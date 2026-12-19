// Chainage measured from the southern viaduct in the NZTM sheet frame.
// Fit to the centreline and the road returns in the 2024 surface model.
export const startE=-633,startS=-2343.25
export const sinA=.48467862,cosA=.87469231
export const crest=792.1,main=243.84
export const pier=[71.1,171.65,272.25,382.08,493.3,crest-main/2,crest+main/2,1090.9]
const curve=[[0,0,0],[1390,0,0],[1458.28,-1.655,-.066],[1483.54,-3.934,-.133],
 [1506.87,-7.944,-.199],[1530.19,-13.319,-.264],[1552.29,-19.851,-.344],
 [1574.39,-28.665,-.438],[1596.85,-39.509,-.541],[1618,-51.2,-.559]]
export function bend(s){
  if(s<=1390)return 0
  for(let i=2;i<curve.length;i++){
    const [x,u,a]=curve[i-1],[y,v,b]=curve[i]
    if(s>y)continue
    const t=(s-x)/(y-x)
    return u+(v-u)*(3-2*t)*t*t+(y-x)*t*(1-t)*((1-t)*a-t*b)
  }
  return -51.2-(s-1618)*.559
}
export const slope=s=>s<1389?0:(bend(s+.2)-bend(s-.2))/.4
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
// The wearing course on the northern viaduct is 635 mm above the
// reflected southern profile. Blend through the north half of the
// vertical curve. On the bend, ease into the measured landfall height
// and bank. See scripts/auckland/harbour-grade.md for the lane checks.
export function level(s,r=0){
  const d=Math.abs(s-crest)
  const grade=d<122?46.26-.05*d*d/244:43.21-.05*(d-122)
  const curve=Math.min(1,Math.max(0,(s-1390)/140))
  const surface=grade-.0163*Math.abs(r)+curve*(.044*r+.0163*Math.abs(r))
  if(s<=crest)return surface
  const t=Math.min(1,Math.max(0,(s-1450)/147))
  return surface+.635*smooth((s-crest)/122)-.265*t*t*(1.4-.4*t)+.037*r*smooth((s-1320)/230)
}
export function bridgePoint(s,r=0){
  const tangent=slope(s)
  const dr=r/Math.hypot(1,tangent)
  const u=s-tangent*dr,R=bend(s)+dr
  return [startE+u*sinA+R*cosA,startS-u*cosA+R*sinA]
}
export function bridgeCoordinate(x,z){
  x-=startE;z-=startS
  const u=x*sinA-z*cosA,v=x*cosA+z*sinA
  if(u<1389)return [u,v]
  let s=u,t=0
  for(let n=0;n<4;n++){
    t=slope(s)
    s+=(u-s+(v-bend(s))*t)/(1+t*t)
  }
  return [s,((v-bend(s))-(u-s)*t)/Math.hypot(1,t)]
}
// Flare the clip-ons into the Shelly Beach Road exit and the third
// northbound approach lane at their measured stations.
export const flare=(s,o)=>o===1?Math.max(0,1-s/88)*5.622:Math.max(0,1-s/182)*3.13
export const ahbRoute={id:623894433,k:1,lanes:8,flags:2,name:'Auckland Harbour Bridge',half:17.5}
export function onHarbour(x,z){
  if(x< -666||x>136||z< -3780||z> -2315)return null
  const [s,r]=bridgeCoordinate(x,z)
  const radius=17.57+flare(s,Math.sign(r))
  return s>=-.15&&s<=1597.32&&Math.abs(r)<radius+.01
    ?{route:ahbRoute,height:level(s,r)-.052,off:r,dist:s,radius}:null
}
export function isHarbour(x,z,k){
  if(k!==1||x< -660||x>133||z< -3780||z> -2312)return false
  const [s,r]=bridgeCoordinate(x,z)
  return s>=-1&&s<=1600&&Math.abs(r)<18.75
}
