// Apartment façades measured in metres along a wall and absolute
// elevations. A recessed half can face a loggia while the other half
// remains at the main glazing plane.
import {facade,apartmentUV} from './architecture-survey-wall.js'

export function towerWall(b,site,A,B,body,frame){
  const [x,z]=site.point(...A),[u,v]=site.point(...B),w=Math.hypot(x-u,z-v)
  return facade(b,{x,z,w,nx:(z-v)/w,nz:(u-x)/w},
    {body,material:'paint',frame,trim:frame,base:site.base??site.units[0].base,kind:3})
}

export function apartmentBay(w,l,r,y,h,n,seed,depth,tint,rail=false){
  if(w.far){
    w.b.panel(tint,5,Math.ceil(n/2),1,w.pos(l,y),w.pos(r,y),w.pos(r,h),w.pos(l,h))
    return
  }
  function pane(a,d,g,t,z){
    if(w.b.level<2)for(let k=1;k<n;k++){
      const x=a+(d-a)*k/n
      w.fill(x-.032,x+.032,g,t,z+.04,w.p.frame,'paint')
    }
    const te=apartmentUV(seed,d-a,t-g,n)
    w.b.face('urbanGlass',tint,w.pos(a,g,z),w.pos(d,g,z),w.pos(d,t,z),w.pos(a,t,z),
      te,rail?[.524,.524,.661,.661]:[.823,.823,.942,.942])
    if(!rail)return
    w.fill(a,d,y+.075,y+1.084,-.093,0xb2c5c4,'screenGlass')
    w.fill(a,d,y+1.048,y+1.097,-.074,0x747a79)
  }
  if(w.b.level===2&&!rail)pane(l,r,y,h,0)
  else w.window(l,r,y,h,{sill:y,top:h,depth,insert:pane})
}
