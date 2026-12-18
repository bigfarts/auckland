// A dense reference sweep checks the new street-edge rule along
// moving and stationary paths, including arbitrary tile-grid angles.
import {strict as assert} from 'node:assert'
import {nearDetail} from '../src/auckland/stream-distance.js'

function project(x,z,ax,az){
  const t=Math.max(0,Math.min(1,(x*ax+z*az)/Math.max(.0001,ax*ax+az*az)))
  return Math.hypot(x-t*ax,z-t*az)
}
function gap(x,z,h){
  return Math.hypot(Math.max(0,Math.abs(x)-h),Math.max(0,Math.abs(z)-h))
}
let checked=0,extra=0
for(const [size,radii] of [[60,[28,37,48]],[120,[24,33,47]]]){
  for(let q=0;q<3;q++)for(const retained of [false,true]){
    const radius=radii[q]+(retained?12:0)
    for(const [ax,az] of [[0,0],[-35,0],[0,68],[27,64],[86,-46]]){
      for(let x=-167;x<183;x+=4.91)for(let z=-174;z<189;z+=5.32){
        const d=project(x,z,ax,az)
        const old=d<(size===60?61:103)+(retained?16:0)
        const near=nearDetail(size,q,x,z,ax,az,d,retained)
        if(old)assert(near)
        else if(d<=size*.7072+radius+1){
          let min=Infinity
          for(let i=0;i<=64;i++)min=Math.min(min,gap(x-ax*i/64,z-az*i/64,size*.5))
          if(min<radius)assert(near,JSON.stringify({x,z,ax,az,min,radius}))
          if(near)assert(min<radius+.011)
        }else assert(!near)
        if(near&&!old)extra++
        checked++
      }
    }
  }
}
assert(extra>5000)
console.log({checked,extra})
