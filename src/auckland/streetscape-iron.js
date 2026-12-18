// A continuous collar and rebated seat around the 600 mm clear opening.
// The road and the top of the footpath share a one-metre ground grid.
// Fit the casting to the local slope, returning the surrounding collar to
// the actual triangles. Work in its tangent frame so the open seams,
// lifting slots and raised tread stay aligned when the street curves.
import {noise} from './world.js'

export function serviceCover(b,h,x,z,tx,tz,foot){
  const X=(u,v)=>x+tx*u+tz*v,Z=(u,v)=>z+tz*u-tx*v
  const road=(u,v)=>h(X(u,v),Z(u,v))+(foot?.132:0)
  const radius=foot?.22:.342
  const gx=(road(radius,0)-road(-radius,0))/(2*radius)
  const gz=(road(0,radius)-road(0,-radius))/(2*radius)
  let centre=road(0,0)
  const top=(u,v,y)=>[X(u,v),centre+gx*u+gz*v+y,Z(u,v)]
  const lip=(u,v)=>[X(u,v),road(u,v)+.003,Z(u,v)]
  const n=foot?4:b.quality===2?48:b.quality?40:28
  // Upward curvature may carry the seal above the secant plane.
  // Raise the plate only as much as is needed for the visible rim.
  let peak=0,dip=0
  for(let i=0;i<n;i++){
    const a=(i+(foot?.5:0))*Math.PI*2/n
    const u=Math.cos(a)*(foot?.287:radius),v=Math.sin(a)*(foot?.253:radius)
    const dy=road(u,v)-centre-gx*u-gz*v
    peak=Math.max(peak,dy)
    dip=Math.min(dip,dy)
  }
  if(peak-dip>.066||gx*gx+gz*gz>.196)return
  centre+=peak+.007
  const chance=noise(x,z,801)
  const plate=chance<.37?0x73736d:chance<.81?0x686965:0x7a6d60
  const frame=chance<.81?0x545552:0x60544a
  const key=0x252520
  function patch(l,r,f,t,y,col,id='kerb'){
    b.face(id,col,top(l,f,y),top(r,f,y),top(r,t,y),top(l,t,y))
  }
  function band(outer,inner,col,id='kerb'){
    for(let i=0,j=n-1;i<n;j=i++){
      b.face(id,col,outer[j],outer[i],inner[i],inner[j])
    }
    return inner
  }
  function tongue(u,v){
    patch(u-.031,u+.031,v-.013,v+.013,.0026,0x85857b)
    patch(u-.026,u+.026,v-.009,v+.009,.0032,key,'iron')
    patch(u-.006,u+.006,v-.009,v+.009,.0048,0x76746e,'metal')
  }
  const colour=chance<.37?0x94948a:chance<.81?0x858580:0x998b7c
  if(foot){
    const rect=(l,w,y,at=top)=>[at(l,w,y),at(-l,w,y),at(-l,-w,y),at(l,-w,y)]
    let edge=band(rect(.217,.19,0,lip),rect(.202,.175,.003),0x7a7970)
    edge=band(edge,rect(.185,.158,.003),frame)
    edge=band(edge,rect(.18,.153,-.001),key)
    band(edge,rect(.175,.148,.0015),0x575751)
    patch(-.175,.175,-.148,.148,.0015,plate)
    // The narrow chevrons are actual raised metal, cast in two rows.
    for(let i=-5;i<=5;i++)for(const s of [-1,1]){
      const u=i*.0282,a=.035*s,v=.132*s
      const t=u+s*.006
      b.face('kerb',colour,top(t-s*.006,a,.002),top(t+s*.006,a,.002),
        top(u+s*.005,v,.0043),top(u-s*.005,v,.0043))
    }
    tongue(0,0)
    return
  }

  // Shared ring vertices avoid a cut through to the asphalt between
  // the frame and plate. Only the narrow worn arris catches a glint.
  const dirs=Array.from({length:n},(_,i)=>{
    const a=i*Math.PI*2/n
    return [Math.cos(a),Math.sin(a)]
  })
  const ring=(r,y)=>dirs.map(([u,v])=>top(r*u,r*v,y))
  const outside=dirs.map(([u,v],i)=>{
    const r=.367+.016*noise(x,z,i+707)
    return lip(u*r,v*r)
  })
  let edge=band(outside,ring(.35,-.002),0x373737)
  edge=band(edge,ring(.345,.003),0x8e8d84)
  edge=band(edge,ring(.322,.003),frame)
  edge=band(edge,ring(.317,-.002),key)
  edge=band(edge,ring(.313,-.002),0x191815,'iron')
  edge=band(edge,ring(.308,.001),0x696a63)
  edge=band(edge,ring(.057,.001),plate)
  edge=band(edge,ring(.048,.003),colour)
  const cap=top(0,0,.002)
  for(let i=0,j=n-1;i<n;j=i++)b.face('kerb',frame,edge[j],edge[i],cap)
  // Wear polishes the crests. A broken herringbone leaves a channel
  // between adjacent ranks for runoff and a clear ring by the slots.
  const turn=chance<.53?1:-1
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    const u=i*.064,v=j*.064,r2=u*u+v*v
    if(r2<.005||r2>.0697||(!i&&Math.abs(j)>2))continue
    const a=(i+j)%2?turn:-turn
    const tone=noise(x+u,z+v,841)
    const metal=tone>.34?colour:plate
    const A=top(u-.022,v-a*.022,.0016),C=top(u+.022,v+a*.022,.0016)
    const L=top(u+.0051*a,v-.0051,.0013),R=top(u-.0051*a,v+.0051,.0013)
    const crown=top(u,v,.0053)
    b.face('kerb',metal,A,L,crown)
    b.face('kerb',metal,L,C,crown)
    b.face('kerb',metal,C,R,crown)
    b.face('kerb',metal,R,A,crown)
  }
  for(const sign of [-1,1])tongue(0,sign*.268)
  patch(-.012,.012,-.012,.012,.004,key,'iron')
  patch(-.007,.007,-.007,.007,.005,0x817e77,'metal')
}
