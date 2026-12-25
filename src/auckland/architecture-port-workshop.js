// Shed 1 and engineering shop. The gables and service wings remain one
// LINZ plan at grade. Ancillary fit from the same 2024 points and ortho.
import {frame,word} from './architecture-frame.js'
import {shopPanels,shopElevations} from './architecture-port-cladding.js'
import {joinedGables} from './architecture-joined-gables.js'
import {workshop,workshopHost} from './architecture-port-workshop-plan.js'

const {twin,west,long,end,lean,low,rear,tall}=workshop
const pale=0xd5d4ce,steel=0x939691,ink=0x565e62

// Flush sheets share the roof inclination exactly. The former ten
// automatic plant detections fall on this same array of rooflights.
function lights(f){
  function sheet(q,x,z,w,d,tone){
    function put(gap,dh,col){
      const l=x-w*.5-gap,r=x+w*.5+gap,t=z-d*.5-gap,b=z+d*.5+gap
      const p=(a,c)=>[a,q.height(a,c)+dh,c]
      f.face(col,p(l,b),p(r,b),p(r,t),p(l,t),25)
    }
    if(!f.coarse)put(.062,.018,steel)
    put(0,.037,tone)
  }
  for(const x of [42.51,54.4,66.28,78.32]){
    for(const z of [-59.73,-50.77,-41.76,-31.94,-22.09,-13.09,-3.23,5.71,15.58,24.5,34.39])
      sheet(twin,x-.003*z,z,2.35,1.8,x===54.4?0xe5dad1:0xdad1c7)
  }
  for(const z of [-12.52,-9.81,-7.28,-3.57,0,2.98,5.71,9.36,12.54]){
    for(const x of [90.25,99.91])sheet(west,x,z,9.16,.84,0xe6e5e1)
  }
  for(const x of [116.44,126.25,136.31])sheet(long,x,-10.63,1,5.86,0xc5c0be)
  for(const x of [111.79,116.52,123.63,129.22,136.41])sheet(long,x,3.36,.85,5.45,0x838381)
  for(const x of [120.14,126.26,132.66])sheet(long,x,1.48,.85,9,0x838381)
  if(f.far)return
  for(const z of [-13.86,-10.38,-6.9,-3.48,-.14,2.92,6.08]){
    for(const x of [145.2,149.2])sheet(end,x,z,3.43,.85,0x7d8080)
    sheet(lean,153.55,z,1.23,1.49,0x858482)
  }
}

function roofPlant(b,f){
  const vent=(q,x,z,top,w)=>{
    const base=q.height(x,z)-w*.29
    f.box(x,base,z,w,top-base-.14,w,0xa7a9a7,ink)
    f.box(x,top-.14,z,w+.12,.14,w+.12,steel,pale,true)
  }
  for(const [x,z,h] of [[47.59,14.56,16.89],[58.5,14.82,14.45],[73.14,14.7,16.86],[49.45,24.98,16.84]])
    vent(twin,x,z,h,1.38)
  for(const [x,z,h] of [[91.55,11.23,20.1],[91.74,4.93,20.1],[98.44,11.41,20.12],[98.46,5.28,20.22]])
    vent(west,x,z,h,1.17)
  for(const x of [119.2,125.3]){
    vent(rear,x,15.3,21.47,1)
    vent(tall,x,21.95,21.47,1)
  }
  for(const x of [87.9,94.64,100.7])vent(low,x,27.8,x===94.64?16.4:16.09,1.18)
  const [x,z,t]=workshop.axis
  b.at(x,0,z,-t,()=>{
    b.pipe([45.7,15.4,-58.83],[45.7,16.63,-58.83],.76,pale,'metal',.76,f.coarse?8:16)
  })
  f.box(93.8,16.69,29.3,16,.53,.81,steel,0x797b78,true)
  for(const u of [86.3,91.9,97.7,101.4]){
    const foot=low.height(u,29.3)-.063
    f.box(u,foot,29.3,.14,16.69-foot,.54,ink)
  }
}

// Surveyed apron canopy with a narrow fall away from the gable end.
// Keep the heavy shutters closed. These are working docks on private
// land, not routes through the warehouse or public doors.
function south(f){
  const corner=(x,z,d=0)=>[x,7.171+.0008*(x-36)-.49044*(z-42.1)-d,z]
  const a=36.9,b=69.9,c=42.2,d=43.11
  const p=[[a,d],[b,d],[b,c],[a,c]],front=p.map(v=>corner(...v)),bottom=p.map(v=>corner(...v,.115))
  f.face(0xb9bbb4,...front,27)
  f.face(steel,...bottom.slice().reverse(),25)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    f.face(steel,bottom[i],bottom[j],front[j],front[i],25)
  }
  for(const [j,x] of [38.45,42.42,46.7,54.15,58.27,62.18,66.51].entries()){
    const plate=(w,y,h,z,tone)=>f.face(tone,[x-w,y,z],[x+w,y,z],[x+w,y+h,z],[x-w,y+h,z],25)
    plate(1.63,2.67,4.14,42.24,ink)
    if(f.far)continue
    plate(1.49,2.84,3.34,42.259,j%3===0?0x858884:0x919591)
    f.box(x,6.19,42.313,3.17,.596,.212,steel,pale,true)
    for(const u of [x-1.551,x+1.551])f.box(u,2.85,42.301,.114,3.43,.137,steel)
    if(f.coarse)continue
    plate(.311,6.2,.56,42.431,ink)
    word(f,'OPQRSTU'[j],[x,6.272,42.446],.411,.353,0xf6f4e4,[1,0])
    for(let i=0;i<26;i++)plate(1.49,3.17+.115*i,.015,42.271,0x717979)
    for(const u of [x-1.419,x+1.419]){
      f.box(u,3.12,42.331,.218,.573,.18,0x3c4345)
      f.line([u,6.06,42.307],corner(u,42.97,.13),.063,steel)
    }
  }
}

function trim(f){
  const {top:a}=twin,d=west.top
  if(f.far)return
  for(const q of [twin,west,low,end]){
    for(const u of [q.left,q.right]){
      const p=z=>[u,q.height(u,z)-.023,z]
      f.line(p(q.top),p(q.end),.185,steel)
    }
  }
  for(const q of [twin,low,long,rear,tall,west,end]){
    for(const ridge of q.breaks){
      const p=v=>q.across?[v,q.height(v,ridge(v)),ridge(v)]:[ridge(v),q.height(ridge(v),v),v]
      f.line(p(q.across?q.left:q.top),p(q.across?q.right:q.end),.13,0xb7b7af)
    }
  }
  if(f.coarse)return
  for(const u of [twin.left-.061,twin.right+.061]){
    const end=u<twin.left?twin.end:d
    const n=Math.ceil((end-a)/16)
    for(let i=0;i<=n;i++){
      const z=a+.22+(end-a-.44)*i/n
      f.box(u,2.74,z,.127,twin.height(u,z)-2.74,.143,steel)
    }
  }
}

export function portWorkshop(b,r){
  if(!workshopHost(r,b.level===3))return false
  const f=frame(b,workshop.axis,0)
  if(b.level===1)f.coarse=true
  f.panel=shopPanels(b,f,workshop)
  joinedGables(f,workshop)
  shopElevations(b,f,workshop)
  lights(f)
  if(!f.far)roofPlant(b,f)
  south(f)
  trim(f)
  return true
}
