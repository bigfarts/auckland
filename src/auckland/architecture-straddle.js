import {frame} from './architecture-frame.js'
import {shopPanels} from './architecture-port-cladding.js'
import {stationStrip} from './night-lamps-strips.js'
import {station,straddleStation} from './architecture-straddle-plan.js'

const {axis,left:l,right:r,top:a,end:d,height,shield,tip,deck,lean}=station
const dark=0x505555,steel=0x7b8181,galv=0xaaaaa4,light=0xc5c8c6
const floor=1.953,sides=[-1,1]
const run=(b,fn)=>b.at(axis[0],0,axis[1],-axis[2],fn)

// Roof and matching soffit. The long unraised translucent sections run
// across the pitch. All four walking and skyline tiers have the strips.
function sheet(f,x0,x1,z0,z1,h,thickness,tone,under){
  const ring=dy=>[[x0,z1],[x1,z1],[x1,z0],[x0,z0]].map(([x,z])=>[x,h(x,z)-dy,z])
  const upper=ring(0),lower=ring(thickness)
  f.face(tone,...upper,27)
  f.face(under,...lower.slice().reverse(),25)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    f.face(galv,lower[i],lower[j],upper[j],upper[i],25)
  }
}

function roof(f){
  const z0=a-.147,z1=d+.315
  sheet(f,l-.089,r+.117,z0,z1,height,.143,0xd4d5d2,0x929897)
  for(const x of [181.13,184.821,188.538]){
    const pane=(s,z,t)=>[x+s*.438,height(x+s*.438,z)+t,z]
    f.face(0xb7b19f,pane(-1,z1-.068,.023),pane(1,z1-.068,.023),
      pane(1,z0+.068,.023),pane(-1,z0+.068,.023),25)
    f.face(0xd4d0bb,pane(-1,d,-.156),pane(1,d,-.156),pane(1,a,-.156),pane(-1,a,-.156),25)
  }
  // Short covered return sits against the outside face of the long
  // wind shield. Its slope is independent of the high roof.
  sheet(f,187.06,196.394,d,-13.174,lean,.098,0x949794,steel)
}

function enclosure(b,f){
  const skin=shopPanels(b,f,station)
  const surface=(x,z,u,v,tone,h=height)=>skin({skin:tone},x,z,u,v,floor,floor,h(x,z),h(u,v))
  surface(l,a,l,d,0xa7aaa7)
  surface(r,a,l,a,0x979d9b)
  surface(l,d,r,d,0x999891)
  surface(r,d,tip,d,0x999891,shield)
  surface(l+.149,d,l+.149,a,0x8d908b)
  surface(l,a+.149,r,a+.149,0x8a8f8e)
  surface(r,d-.149,l,d-.149,0x858782)
  surface(tip,d-.149,r,d-.149,0x858782,shield)
  // Return the edge of the sloping screen and both exposed ends.
  const cap=(x,z,y)=>[x,y,z]
  for(const [x,z,u,v,h] of [[r,a+.149,r,a,height],[tip,d,tip,d-.149,shield]]){
    f.face(steel,cap(x,z,floor),cap(u,v,floor),cap(u,v,h(u,v)),cap(x,z,h(x,z)),25)
  }
  f.face(galv,[r,shield(r),d],[tip,shield(tip),d],[tip,shield(tip),d-.149],[r,shield(r),d-.149],25)
  if(f.far)return
  f.line([r,shield(r),d-.069],[tip,shield(tip),d-.069],.117,steel,.262)
  // Portals and bracing are estimates set inside the wall measurements.
  for(let j=0;j<=3;j++){
    const x=l+.279+(r-l-.447)*j/3
    const p=(z,dy)=>[x,height(x,z)-dy,z]
    f.line(p(a+.12,.317),p(d-.12,.317),.329,dark,.131)
    f.line(p(a+.12,.479),p(d-.12,.479),.047,galv,.219)
    for(const side of sides){
      const z=side<0?a+.218:d-.218
      const h=height(x,z)-.45
      f.box(x,floor,z,.196,h-floor,.162,steel)
      f.line([x,h-1.551,z],p(z-side*1.471,.47),.117,steel)
      if(!f.coarse){
        f.box(x,2.257,z,.243,.817,.216,dark)
        for(const y of [3.376,3.809,4.242])f.box(x,y,z,.214,.129,.184,0xb99436)
      }
    }
  }
  for(let j=0;j<5;j++){
    const z=a+.865+(d-a-1.73)*j/4
    f.line([l+.13,height(l,z)-.236,z],[r,height(r,z)-.236,z],.121,steel)
  }
  for(const z of [a+.812,d-.812]){
    for(const x of [182.825,188.25]){
      const y=height(x,z)-.678
      f.box(x,y,z,1.653,.119,.212,steel)
      if(b.level<2)run(b,()=>stationStrip(b,x,y-.021,z,1.56,.034,.184,0xf4f1e3,2.354,true))
    }
  }
}

// Four landings on the north wall, with two separate descending
// traces in the outer half and one rising trace in the inner half.
// The treads and frames are visual equipment, not a public staircase.
function stairs(b,f){
  const A=181.311,B=184.723
  const landing=[180.159,185.878],north=-27.725,south=-25.258
  const mid=(north+south)*.5
  const rail=(x,z,y,u,v,h)=>{
    f.line([x,y+1.021,z],[u,h+1.021,v],.046,galv)
    for(const k of [0,.5,1]){
      const p=x+(u-x)*k,q=z+(v-z)*k,r=y+(h-y)*k
      f.line([p,r-.063,q],[p,r+1.037,q],.044,steel)
    }
    if(!f.coarse)f.line([x,y+.521,z],[u,h+.521,v],.034,galv)
  }
  for(const x of landing)for(const z of [north,south])
    f.box(x,floor,z,.13,deck[4]-floor,.13,steel)
  for(let j=0;j<4;j++){
    const s=j%2?-1:1,x=s>0?A:B,u=s>0?B:A,y=deck[j],h=deck[j+1]
    const v=mid+s*.591
    const edge=s>0?landing[1]:landing[0]
    f.box((edge+u)*.5,h-.145,mid,Math.abs(edge-u),.145,south-north,steel,galv,true)
    for(const k of sides){
      const z=v+k*.534
      f.line([x,y-.074,z],[u,h-.074,z],.158,galv,.099)
      if(!f.far&&k===s)rail(x,z,y,u,z,h)
    }
    if(!f.far){
      rail(edge,north,h,edge,south,h)
      rail(u,north,h,edge,north,h)
      if(j===1||j===3){
        const lo=edge+.115,hi=u-.09
        f.face(dark,[hi,h,a-.091],[lo,h,a-.091],[lo,h+2.113,a-.091],[hi,h+2.113,a-.091],25)
        f.box((lo+hi)/2,h+.027,a-.114,hi-lo-.097,2.018,.052,galv)
      }
    }
    const n=f.coarse?1:j?15:17
    for(let k=1;k<=n;k++){
      const l=x+(u-x)*(k-1)/n,r=x+(u-x)*k/n
      const top=y+(h-y)*k/n,base=f.coarse?y:top
      const p=v+s*.502,q=v-s*.502
      f.face(light,[l,base,p],[r,top,p],[r,top,q],[l,base,q],25)
      if(!f.coarse)f.face(steel,[l,top-.044,q],[l,top-.044,p],[l,top,p],[l,top,q],25)
    }
  }
  if(f.far)return
  run(b,()=>{
    for(const x of landing)for(const z of [north,south])b.hit(x,z,.13,.13)
    b.hit(A+1.17,mid+.59,2.46,1.117)
  })
}

function service(b,f){
  if(f.far)return
  // Two low units resolve separately below the foot of the stairs.
  for(const x of [186.96,188.758]){
    f.box(x,2.024,-26.083,1.332,2.014,1.477,galv,light)
    f.box(x,2.741,-26.83,1.094,1.19,.047,dark)
    if(!f.coarse)for(let j=0;j<9;j++)f.box(x,2.756+.125*j,-26.871,1.096,.064,.061,steel)
  }
  for(const x of [187.38,191.89,196.137]){
    const z=-13.391
    f.box(x,floor,z,.09,lean(x,z)-floor,.09,galv)
    f.line([x,4.418,z],[x,5.135,z-.846],.048,steel)
  }
  f.line([187.07,5.132,-13.266],[196.362,5.108,-13.266],.131,steel)
  run(b,()=>{
    b.hit((tip+r)/2,d-.074,tip-r,.159)
    for(const x of [186.96,188.758])b.hit(x,-26.083,1.332,1.522)
    for(const x of [187.38,191.89,196.137])b.hit(x,-13.391,.09,.09)
  })
}

export function straddleBay(b,r){
  if(!straddleStation(r))return false
  const f=frame(b,axis,0)
  if(b.level===1)f.coarse=true
  roof(f)
  enclosure(b,f)
  stairs(b,f)
  service(b,f)
  return true
}
