import {frame} from './architecture-frame.js'
import {forkHost,forklifts} from './architecture-forklifts-plan.js'
import {shopPanels,windows,shutter,door} from './architecture-port-cladding.js'

const {axis,l,r,a,d,ridge,height,edge,covers,low}=forklifts
const steel=0x707777,light=0xc6c6bf,dark=0x4f5657,base=1.955

// Follow the slight skew of the measured crest. Extend the roof beyond
// the wall. The exposed undersides of the eaves are visible from below.
function sheet(f,p,h,c,d){
  const layer=w=>p.map(([x,z])=>[x,h(x,z)-w,z])
  const top=layer(0),bottom=layer(d)
  f.face(c,...top,27)
  f.face(steel,...bottom.slice().reverse(),25)
  for(let j=0;j<4;j++){
    const k=(j+1)%4
    f.face(light,bottom[j],bottom[k],top[k],top[j],25)
  }
}
function plate(f,q){
  const [x,z,u,v]=q.edge
  sheet(f,[[x,v],[u,v],[u,z],[x,z]],q.h,q.colour,.105)
}
function roof(f){
  const [x,z,u,v]=edge
  const p=x=>[x,ridge(x)]
  sheet(f,[p(x),p(u),[u,z],[x,z]],height,0xafa497,.138)
  sheet(f,[[x,v],[u,v],p(u),p(x)],height,0xa5a198,.138)
  for(const q of covers)plate(f,q)
  if(f.far)return
  f.line([x,height(...p(x)),ridge(x)],[u,height(...p(u)),ridge(u)],.063,light,.246)
  // Three short light patches are flush with the northern plane.
  for(const [cx,cz] of [[165.6,-57.78],[176.96,-57.77],[174.79,-53.31]]){
    const point=(x,z)=>[x,height(x,z)+.033,z]
    f.face(0xdddcd6,point(cx-.181,cz+.193),point(cx+.181,cz+.193),
      point(cx+.181,cz-.193),point(cx-.181,cz-.193),25)
  }
  // Aerial shadow and a cluster above the ridge, not another roof.
  const mx=176.35,mz=-51.678
  f.box(mx,11.201,mz,.103,4.25,.103,dark)
  f.line([mx-.512,15.38,mz],[mx+.512,15.38,mz],.073,steel)
  if(!f.coarse){
    for(const x of [mx-.357,mx,mx+.357])
      f.line([x,15.38,mz-.337],[x,15.38,mz+.337],.036,light)
    for(const z of [mz-1.66,mz+1.66])f.line([mx,12.41,mz],[mx,height(mx,z),z],.042,steel)
  }
}

function elevations(b,f,panel){
  const surface=(x,z,u,v,y=base)=>panel({skin:0xb0aca5},x,z,u,v,y,y,height(x,z),height(u,v))
  const x=ridge(l),z=ridge(r),bay=-54.924,head=7.161
  surface(r,a,l,a)
  surface(l,d,r,d)
  surface(r,d,r,z)
  surface(r,z,r,a)
  surface(l,a,l,bay,head)
  surface(l,bay,l,x)
  surface(l,x,l,d)
  // Estimated joinery. The sole uncanopied bay on the clear service
  // lane gets a closed shutter. The lower west awning shades the door.
  if(!f.far)shutter(b,forklifts,l,a,l,bay,head,1,.584)
  else f.face(steel,[l,base,a],[l,base,bay],[l,head,bay],[l,head,a],25)
  for(const y of [d,a]){
    const north=y===a
    for(const x of [l+.481,l+5.599,l+10.717]){
      const u=x+4.196
      windows(f,north?u:x,y,north?x:u,y,7.16,8.274,4)
    }
  }
  windows(f,l,-53.755,l,-50.904,3.492,4.652,3)
  windows(f,l,-48.795,l,-45.203,3.492,4.652,3)
  door(f,l,-49.872,-1,0,2.69)
  door(f,168.047,a,0,-1,2.64)
  door(f,173.746,d,0,1,2.576)
  windows(f,167.043,a,164.198,a,3.735,5.108,3)
  windows(f,173.167,a,169.056,a,3.735,5.108,4)
  windows(f,168.055,d,172.61,d,3.72,5.096,4)
  if(f.far)return
  for(const q of covers){
    const [x,z,u,v]=q.edge
    const west=u===l,north=v===a
    for(let j=0;j<=3;j++){
      const t=.027+.946*j/3
      const i=west?x+.141:x+(u-x)*t,k=west?z+(v-z)*t:north?z+.122:v-.122
      const h=q.h(i,k)-.119
      f.line([i,h,k],[west?l:i,h-.453,west?k:north?a:d],.059,steel)
    }
    if(west)continue
    for(const i of [l+.152,r-.152]){
      const k=north?a-.116:d+.116
      f.box(i,base,k,.112,6.58,.122,steel)
      f.line([i,8.491,k],[i,8.839,north?edge[1]:edge[3]],.105,steel)
    }
  }
}

// Detached low structures in the service yard, each with its own
// plane. Keep the narrow strip by the east gable open at grade.
function yard(b,f,panel){
  for(const q of low){
    const [x,z,u,v]=q.base
    plate(f,q)
    const tone=q===low[0]?0xa69d8e:0xc2c4c2
    const wall=(a,c,d,e)=>panel({skin:tone},a,c,d,e,base,base,q.h(a,c),q.h(d,e))
    wall(x,z,x,v)
    wall(x,v,u,v)
    wall(u,v,u,z)
    wall(u,z,x,z)
    if(f.far)continue
    door(f,u,v-1.364,1,0,2.486)
    windows(f,u,z+3.35,u,z+.598,3.604,4.51,3)
    b.at(axis[0],0,axis[1],-axis[2],()=>b.hit((x+u)/2,(z+v)/2,u-x,v-z))
  }
}

export function forkWarehouse(b,r){
  if(!forkHost(r))return false
  const f=frame(b,axis,0),panel=shopPanels(b,f,forklifts)
  if(b.level===1)f.coarse=true
  roof(f)
  elevations(b,f,panel)
  yard(b,f,panel)
  return true
}
