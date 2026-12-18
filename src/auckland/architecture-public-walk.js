// The face is the leading edge of the portico slab in the Remuera
// Library survey. u runs along the facade, v from the door toward the
// pavement. Heights are metres above NZVD, including the public steps.
export const remuera={
  id:3998352,x:4427.75,z:2790.55,c:-.9961747239492229,s:-.087383747714833,
  back:-1.528,front:.436,deck:82.971,rise:.151,going:.332,stairs:6,width:2.196,
  columns:1.824,rail:2.019
}
export const forecourt={
  beds:[[-12.82,-5.46,82.226],[5.46,12.353,82.281]],
  hedge:[[-12.83,-4.977,-2.696],[5.875,13.922,-1.911]],
  seats:[-10.11,-7.375,9.776],
  lower:[[3.807,82.024],[4.187,81.888],[4.556,81.749]],
  side:3.911
}
export const eden={
  id:4012643,x:1014.35,z:2902.05,c:.2470037050833606,s:-.9690145353270466,
  yaw:1.321209401357916,front:.194,deck:95.324,rise:.151,going:.306,stairs:6,width:2.194
}
export const mary={x:-923.3,z:-5159.4,half:2.201,end:9.624}
export const teAtatu={
  id:3693794,x:-8712.0472,z:-1812.3199,c:-.0819156,s:.9966393,
  posts:[-10.388,-5.539,-.738,4.246,9.376],column:1.936
}
export const birkenhead={
  id:3871879,x:-1998,z:-4887.35,c:-.6638549828,s:.7478613255,
  deck:76.091,door:-10.59,half:5.394,front:.814,back:-1.947,
  planters:[[-18.93,-17.74,.946,.84],[-3.86,18.704,1.39,1.21]]
}
function birkPoint(x,z){
  const p=birkenhead
  return [(x-p.x)*p.c+(z-p.z)*p.s,-(x-p.x)*p.s+(z-p.z)*p.c]
}
export const fireCourt={x:-987.2,z:849.35,c:-.80835595976,s:.58869401417}
export const fireSteps={
  x:-977.85,z:839.05,c:-.8111763787473867,s:.5848015753760211,
  u:-3.874,front:.985,width:1.214,stairs:6,going:.328,rise:.145,deck:41.868
}
function firePoint(x,z){
  const p=fireSteps
  return [(x-p.x)*p.c+(z-p.z)*p.s-p.u,-(x-p.x)*p.s+(z-p.z)*p.c]
}
export const edenRamp={
  x:997.05,z:2890.4,c:-.968277323709355,s:-.24987801902177972,
  side:1.237,end:1.573,start:-11.48,level:95.384,base:94.229,going:.307,rise:.167,stairs:5
}
export function rampLevel(u,v){
  const a=edenRamp
  if(v<.025||u<a.start||u>a.side+.031)return null
  if(u< -a.side)return v>a.end?null:a.base+(a.level-a.base)*(u-a.start)/(-a.side-a.start)
  const i=Math.max(0,Math.ceil((v-a.end)/a.going))
  return i>a.stairs?null:a.level-i*a.rise
}
function rampPoint(x,z){
  const a=edenRamp
  return [(x-a.x)*a.c+(z-a.z)*a.s,-(x-a.x)*a.s+(z-a.z)*a.c]
}
const a=remuera
export const stepEdge=i=>a.front+i*a.going
export const stepLevel=i=>a.deck-i*a.rise

function near(x,z){
  return Math.abs(x-a.x)<15.4&&Math.abs(z-a.z)<6.2
}
function local(x,z){
  return [(x-a.x)*a.c+(z-a.z)*a.s,-(x-a.x)*a.s+(z-a.z)*a.c]
}
export function porticoArcade(id,x,z,r=.218){
  if(id===birkenhead.id){
    const [u,v]=birkPoint(x,z),p=birkenhead
    return Math.abs(u-p.door)<p.half-r&&v>p.back+r
  }
  if(id!==a.id||!near(x,z))return false
  const [u,v]=local(x,z)
  return v>a.back+r&&Math.abs(u)<2.238-r
}
export function publicFloor(x,z){
  if(Math.abs(x-birkenhead.x)<14&&Math.abs(z-birkenhead.z)<15){
    const [u,v]=birkPoint(x,z),p=birkenhead
    if(Math.abs(u-p.door)<p.half&&v>p.back&&v<p.front)return p.deck
  }
  if(Math.abs(x-fireSteps.x)<8&&Math.abs(z-fireSteps.z)<8){
    const [u,v]=firePoint(x,z),p=fireSteps
    if(Math.abs(u)<p.width&&v>=0&&v<p.front+p.stairs*p.going)
      return p.deck-Math.max(0,Math.ceil((v-p.front)/p.going))*p.rise
  }
  if(Math.abs(x-edenRamp.x)<12&&Math.abs(z-edenRamp.z)<4)return rampLevel(...rampPoint(x,z))
  if(Math.abs(x-eden.x)<3&&Math.abs(z-eden.z)<3){
    const u=(x-eden.x)*eden.c+(z-eden.z)*eden.s
    const v=-(x-eden.x)*eden.s+(z-eden.z)*eden.c
    if(v>-.02&&v<=eden.front+eden.going*eden.stairs){
      const i=Math.max(0,Math.ceil((v-eden.front)/eden.going))
      if(Math.abs(u)<=eden.width+i*.061)return eden.deck-eden.rise*i
    }
  }
  if(!near(x,z))return null
  const [u,v]=local(x,z)
  if(v>stepEdge(a.stairs)&&Math.abs(u)<forecourt.side){
    for(const [end,height] of forecourt.lower)if(v<=end)return height
    return null
  }
  if(v<a.back||v>stepEdge(a.stairs))return null
  let index=0
  if(v>a.front)index=Math.ceil((v-a.front)/a.going)
  if(Math.abs(u)>a.width+index*.074)return null
  return stepLevel(index)
}
export function publicBlocked(x,z,r=.218){
  if(Math.abs(x-teAtatu.x)<5&&Math.abs(z-teAtatu.z)<12){
    const p=teAtatu
    const v=-(x-p.x)*p.s+(z-p.z)*p.c
    if(Math.abs(v-p.column)<r+.096){
      const u=(x-p.x)*p.c+(z-p.z)*p.s
      if(p.posts.some(t=>Math.abs(u-t)<r+.238))return true
    }
  }
  if(Math.abs(x-birkenhead.x)<18&&Math.abs(z-birkenhead.z)<18){
    const [u,v]=birkPoint(x,z),p=birkenhead
    for(const [l,end,mid,w] of p.planters){
      if(u>l-.104-r&&u<end+.104+r&&Math.abs(v-mid)<w*.5+r+.071)return true
    }
    if(v>p.back-.181&&v<p.front+r&&Math.abs(Math.abs(u-p.door)-p.half-.161)<r+.161)return true
  }
  if(Math.abs(x-fireSteps.x)<8&&Math.abs(z-fireSteps.z)<8){
    const [u,v]=firePoint(x,z)
    if(v>-.11&&v<3.017+r&&Math.abs(Math.abs(u)-fireSteps.width-.107)<r+.123)return true
  }
  if(Math.abs(x-mary.x)<3.1&&Math.abs(z-mary.z-mary.end+.254)<r+.276)
    return Math.abs(Math.abs(x-mary.x)-mary.half)<r+.254
  if(Math.abs(x-edenRamp.x)<12&&Math.abs(z-edenRamp.z)<4){
    const [u,v]=rampPoint(x,z)
    const {side,end,start,going,stairs}=edenRamp
    if(u>start-r&&u< -side+r&&(Math.abs(v-end)<r+.043||Math.abs(v-.04)<r+.033))return true
    if(Math.abs(Math.abs(u)-side)<r+.061&&v>(u<0?end-.077:0)&&v<end+going*stairs)return true
  }
  if(Math.abs(x-eden.x)<3&&Math.abs(z-eden.z)<3){
    const u=(x-eden.x)*eden.c+(z-eden.z)*eden.s
    const v=-(x-eden.x)*eden.s+(z-eden.z)*eden.c
    return v>0&&v<eden.front+eden.going*(eden.stairs-1)&&
      Math.abs(u)>eden.width-r+.032&&Math.abs(u)<eden.width+.323
  }
  if(!near(x,z))return false
  const [u,v]=local(x,z),xAbs=Math.abs(u)
  for(const [l,rgt] of forecourt.beds)if(u>l-r&&u<rgt+r&&Math.abs(v-2.427)<.922+r)return true
  for(const [l,rgt,mid] of forecourt.hedge)if(u>l-r&&u<rgt+r&&Math.abs(v-mid)<.536+r)return true
  if(Math.abs(v-3.76)<.326+r&&forecourt.seats.some(x=>Math.abs(u-x)<.941+r))return true
  if(v>3.327-r&&v<4.537+r&&Math.abs(xAbs-1.717)<.032+r)return true
  if(v<a.back-.26||v>stepEdge(a.stairs)+r)return false
  if(Math.hypot(xAbs-a.columns,v+.152)<r+.282)return true
  if(v>-.233&&v<stepEdge(a.stairs)-.018&&Math.abs(xAbs-a.rail)<r+.032)return true
  return v<stepEdge(a.stairs)-.311&&xAbs>a.rail&&xAbs<a.width+.283
}
