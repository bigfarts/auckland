import {entrySpan} from './architecture-entry-span.js'
import {ficklingBlocked,ficklingFloor,ficklingLink} from './architecture-link-fickling-plan.js'

// On the east of Grafton Road, the OSM links and the 1 m DTM follow
// the buried part of the bank. Separate the measured suspended plates
// from the lower vehicle lanes and connect them to their actual storey.
// U follows the surveyed front, V points up the bank towards the street.
function plate(number,id,link,x,z,yaw,u,start,end,y1,y2,half,tilt){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const point=(u,v)=>[x+c*u+s*v,z-s*u+c*v]
  const along=(X,Z)=>c*(X-x)-s*(Z-z)
  const out=(X,Z)=>s*(X-x)+c*(Z-z)
  const deck=(a,v)=>y1+(y2-y1)*(v-start)/(end-start)+tilt*(a-u)
  return {number,id,link,x,z,yaw,u,start,end,y1,y2,half,tilt,c,s,point,along,out,deck}
}

export const bridgeOffices=[
  plate(60,3919612,1087118431,1755.55,83.15,-2.0155782497740256,4.92,2.314,-1.583,31.038,30.994,.804,.006),
  plate(72,3919616,1087118424,1737.55,135.8,-1.9729829799129395,3.476,4.913,-1.941,37.359,37.913,.898,.009),
  plate(76,3919573,1087118407,1729.4,164.6,-2.0169018757382875,1.474,7.547,-1.683,38.897,39.242,.765,-.008),
  plate(2,3919572,1087118415,1759.45,169.2,-1.3990361754666665,.804,5.165,-1.572,32.607,33.135,.829,-.012)
]
const [sixty,seventyTwo,seventySix,kari]=bridgeOffices
const byFootprint=new Map(bridgeOffices.map(o=>[o.id,o]))
const byRoute=new Map(bridgeOffices.map(o=>[o.link,o]))
export const officePlate=id=>byFootprint.get(id)
export const officeLink=id=>byRoute.get(id)
export function officeBridge(route,points){
  ficklingLink(route,points)
  const o=officeLink(route.id)
  if(!o)return
  entrySpan(route,points,o.point,o.u,o.start,o.end,o.y1,o.y2,o.half,o.start-.205,-o.tilt)
}
export function officeOpen(id,x,z,r){
  const o=officePlate(id)
  if(!o)return false
  return o.out(x,z)>o.end-.234+r&&Math.abs(o.along(x,z)-o.u)<o.half-r
}

// Three porcelain treads turn up the oblique forecourt at 60. At 72,
// five transverse steps land above the public approach before a lighter
// continuous ramp to the door. Rise heights include the drainage falls.
export const courtRight=v=>5.957-.465*Math.max(0,v-3.814)
export const courtLeft=1.557
export const courtLevel=(u,v)=>31.038+.022*(v-2.314)+.006*(u-4.92)
export const stair60=[5.978,6.285,6.592,7.415]
export const stair72=[4.913,5.2,5.487,5.774,6.061,6.991]
export function level60(u,v){
  if(v<stair60[0])return courtLevel(u,v)
  if(v<stair60[1])return 31.282
  if(v<stair60[2])return 31.451
  return 31.62+.061*(v-stair60[2])
}
export function level72(u,v){
  let n=0
  while(n<5&&v>=stair72[n])n++
  return 37.359-n*.158+.009*(u-seventyTwo.u)
}
const around60=(x,z)=>x>1745&&x<1754&&z>80&&z<90
const around72=(x,z)=>x>1728&&x<1735&&z>133&&z<140
export function officeFloor(x,z,h){
  if(x>464&&x<501&&z>5714&&z<5752)return ficklingFloor(x,z,h)
  if(around60(x,z)){
    const u=sixty.along(x,z),v=sixty.out(x,z)
    if(u<courtLeft||u>courtRight(v)||v<2.314||v>stair60[3])return
    const level=level60(u,v)
    if(h==null||Math.abs(h-level)<1.21)return level
  }else if(around72(x,z)){
    const u=seventyTwo.along(x,z),v=seventyTwo.out(x,z)
    if(Math.abs(u-seventyTwo.u)>1.016||v<seventyTwo.start||v>stair72[5])return
    const level=level72(u,v)
    if(h==null||Math.abs(h-level)<1.21)return level
  }
}
export function officeBlocked(x,z,h){
  if(x>460&&x<524&&z>5712&&z<5771)return ficklingBlocked(x,z,h)
  if(around60(x,z)){
    const u=sixty.along(x,z),v=sixty.out(x,z)
    if(h!=null&&h<29.79)return
    if(v<2.072||v>7.38||u<-.978||u>courtRight(v)+.196)return
    if(v<6.013&&u<1.724||v<5.211&&u<2.56&&v>4.324)return true
    if(v<6.851&&u>courtRight(v)-.194)return true
    if(v<2.534&&u<4.327)return true
    if(v>6.86&&u<courtLeft||v>6.013&&u<1.78)return
    return h!=null&&Math.abs(h-level60(u,v))>1.21
  }
  if(around72(x,z)){
    const u=seventyTwo.along(x,z),v=seventyTwo.out(x,z)
    if(v<seventyTwo.start||v>6.53||Math.abs(u-seventyTwo.u)>1.127)return
    return Math.abs(u-seventyTwo.u)>seventyTwo.half-.195||h!=null&&Math.abs(h-level72(u,v))>1.21
  }
}

const smooth=t=>t<0?0:t>=1?1:t*t*(3-2*t)
export function officeGrade(x,z,h){
  const o=z<101?sixty:z<149?seventyTwo:x<1741?seventySix:kari
  const v=o.out(x,z)
  if(v<.243||v>12.328)return h
  const u=o.along(x,z),offset=u-o.u
  let weight,target
  if(o===sixty){
    if(v>9.43||u<-.326||u>7.667)return h
    weight=smooth((u+.326)/1.42)*smooth((7.667-u)/1.597)*smooth((9.43-v)/1.477)*smooth((v-.52)/1.684)
    target=30.806+.022*(v-2.314)+.006*offset+.577*smooth((v-5.883)/1.556)+.064*Math.max(0,v-7.417)
  }else if(o===seventyTwo){
    weight=smooth((3.565-Math.abs(offset))/1.783)*smooth((v-1.582)/2.679)*smooth((9.657-v)/1.81)
    target=36.407+.009*offset+.046*Math.max(0,v-6.989)
  }else if(o===seventySix){
    weight=smooth((3.773-Math.abs(offset))/2.078)*smooth((v-2.786)/3.987)*smooth((12.328-v)/2.325)
    target=38.729-.008*offset-.017*(v-7.547)
  }else{
    weight=smooth((3.897-Math.abs(offset))/2.287)*smooth((v-2.761)/2.135)*smooth((9.065-v)/1.826)
    target=32.442-.012*offset+.082*(v-5.165)
  }
  return h+(target-h)*weight
}

export function officePaving(g,b){
  if(Math.abs(b.cx-1742)>b.size*.5+35||Math.abs(b.cz-128)>b.size*.5+63)return
  for(const o of bridgeOffices){
    g.save()
    g.transform(o.c,-o.s,o.s,o.c,o.x,o.z)
    g.fillStyle='#00c400'
    if(o===sixty)g.fillRect(1.29,2.439,4.477,5.407)
    else g.fillRect(o.u-o.half-.247,o.start-.36,2*o.half+.494,o===kari?2.68:o===seventySix?5.703:6.872)
    g.restore()
  }
}
