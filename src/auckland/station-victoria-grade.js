import {stations,groundPoint,localPoint} from './station-index.js'

// The public ramp rises east from the station under Albert Street.
// Local metres and NZVD2016. The first 19 m are under the plaza. The
// two returns tie to the mapped U wall either side of footway 1209038681.
// See scripts/auckland/te-waihorotiu.md for the grade evidence.
export const portal={axis:-106.248,x:-106.869,z:-19.19,y:17.003,half:3.174,high:21.563}
export const kerb={x:-106.397,z:-47.216,y:18.683,half:3.178,high:18.496}

export function rampPoint(side,t){
  const {x,y,z,half,high}=portal
  return {x:x+side*half+t*(kerb.x-x+side*(kerb.half-half)),
    y:y+t*(kerb.y-y),z:z+t*(kerb.z-z),
    high:high+t*(kerb.high-high)-side*.111*(1-t)}
}

// The original terrain mixes upper and lower levels for several
// metres behind the doorway. Recover the apron only between the crest
// and the unbroken walk above the crossing, fading into both shoulders.
export function victoriaApron(x,z,original){
  if(x<1229||x>1247||z< -879||z> -861)return original
  const [u,v]=localPoint(stations.get('Te Waihorotiu')[0],x,z)
  const d=v-portal.z,off=portal.x-u
  if(d<=0||d>=7.59||Math.abs(off)>=4.81)return original
  const t=Math.max(-1,Math.min(1,off/portal.half))
  const low=portal.high+.111*t,high=23.01-.14*t-.107*t*t
  const y=low+(high-low)*d/7.59
  const f=Math.min(1,(4.81-Math.abs(off))/1.69,(7.59-d)/2.21)
  return original+(y-original)*f*f*(3-2*f)
}

// Preserve the break in grade right across the portal. A height
// inferred from the footway centre would fold the street down into it.
export function victoriaBanks(path,put){
  if(path.join(',')!=='668,3438,406,3334,416,3308,430,3276,448,3282,689,3378')return false
  const [s]=stations.get('Te Waihorotiu')
  function at(side,t){
    const p=rampPoint(side,t)
    const [x,z]=groundPoint(s,p.x,p.z)
    return {x,z,lo:p.y-.246+t*.037,hi:p.high,strength:1}
  }
  const ends=[at(1,1),at(1,0),at(-1,0),at(-1,1)]
  let u=0
  for(let i=1;i<ends.length;i++){
    const a=ends[i-1],b=ends[i]
    const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
    a.u=u
    put({a,b,len,dx,dz,nx:dz/len,nz:-dx/len,spec:'victoria',portal:i===2})
    u+=len
  }
  return true
}
