// The face is the leading edge of the portico slab in the Remuera
// Library survey. u runs along the facade, v from the door toward the
// pavement. Heights are metres above NZVD, including the public steps.
export const remuera={
  id:3998352,x:4427.75,z:2790.55,c:-.9961747239492229,s:-.087383747714833,
  back:-1.528,front:.436,deck:82.971,rise:.151,going:.332,stairs:6,width:2.196,
  columns:1.824,rail:2.019
}
export const eden={
  id:4012643,x:1014.35,z:2902.05,c:.2470037050833606,s:-.9690145353270466,
  yaw:1.321209401357916,front:.194,deck:95.324,rise:.151,going:.306,stairs:6,width:2.194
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
  return Math.abs(x-a.x)<4&&Math.abs(z-a.z)<4
}
function local(x,z){
  return [(x-a.x)*a.c+(z-a.z)*a.s,-(x-a.x)*a.s+(z-a.z)*a.c]
}
export function porticoArcade(id,x,z,r=.218){
  if(id!==a.id||!near(x,z))return false
  const [u,v]=local(x,z)
  return v>a.back+r&&Math.abs(u)<2.238-r
}
export function publicFloor(x,z){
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
  if(v<a.back||v>stepEdge(a.stairs))return null
  let index=0
  if(v>a.front)index=Math.ceil((v-a.front)/a.going)
  if(Math.abs(u)>a.width+index*.074)return null
  return stepLevel(index)
}
export function publicBlocked(x,z,r=.218){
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
  if(v<a.back-.26||v>stepEdge(a.stairs)+r)return false
  if(Math.hypot(xAbs-a.columns,v+.152)<r+.282)return true
  if(v>-.233&&v<stepEdge(a.stairs)-.018&&Math.abs(xAbs-a.rail)<r+.032)return true
  return v<stepEdge(a.stairs)-.311&&xAbs>a.rail&&xAbs<a.width+.283
}
