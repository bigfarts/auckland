// Closed cement storage at the Port of Auckland. Dimensions and grade
// use the BA32 3505 profile described in cement-terminal.md.
import {frame} from './architecture-frame.js'

const steel=0x939d9f,shade=0x727e84,pale=0xb9bdba
const blue=0x41648b,edge=0xabc0c8,concrete=0xb3b1a9
const turn=Math.PI*2
const polar=(a,r,y)=>[Math.cos(a)*r,y,-Math.sin(a)*r]

function shell(b,p){
  const {x,z,base,r,lip,peak,tint}=p
  const f=frame(b,[x,z,0],0)
  const near=b.level===0
  const radius=peak-lip,n=near?90:f.coarse?48:72
  const steps=near?23:f.coarse?12:18
  const bands=[[base-1.24,r,0,.59],[4.22,r,0,.85],[lip,radius,0,.93]]
  for(let k=1;k<=steps;k++){
    const t=k*Math.PI*.5/steps
    bands.push([lip+radius*Math.sin(t),radius*Math.cos(t),t,.93+.07*Math.sin(t)])
  }
  for(let j=0;j<n;j++){
    const a=turn*j/n,g=turn*(j+1)/n
    const pt=(q,d,y)=>[x+Math.cos(q)*d,y,z-Math.sin(q)*d]
    const normal=(q,t)=>({x:Math.cos(q)*Math.cos(t),y:Math.sin(t),z:-Math.sin(q)*Math.cos(t)})
    for(let k=1;k<bands.length;k++){
      const [y,d,t,l]=bands[k-1],[h,w,u,m]=bands[k]
      const col=k===1?concrete:tint,tip=k===bands.length-1
      if(f.far)f.face(col,polar(a,d,y),polar(g,d,y),polar(g,w,h),tip?null:polar(a,w,h),22)
      else{
        const s=turn*radius/1.5/n,left=s*j,right=s*(j+1)
        const lo=(y<lip?y-lip:t*radius)/1.5,hi=(h<lip?h-lip:u*radius)/1.5
        b.face('plaster',col,pt(a,d,y),pt(g,d,y),pt(g,w,h),tip?null:pt(a,w,h),
          [left,lo,right,lo,right,hi,left,hi],[l,l,m,m],[normal(a,t),normal(g,t),normal(g,u),normal(a,u)])
      }
    }
    // The blue lower runs stay visible beyond the white shell. Their
    // widths and individual bracket locations are representative.
    if(!near){
      f.face(blue,polar(a,r+.34,3.82),polar(g,r+.34,3.82),polar(g,r+.34,4.43),polar(a,r+.34,4.43),25)
      f.face(steel,polar(a,r+.34,4.43),polar(g,r+.34,4.43),polar(g,r-.1,4.43),polar(a,r-.1,4.43),25)
    }else{
      // The manifold sits directly against the skirt. Build the
      // exposed front and top without hidden backs and end caps.
      for(const [offset,y] of [[.64,3.89],[.42,4.03],[.2,4.19]]){
        const d=r+offset
        f.face(blue,polar(a,d,y-.11),polar(g,d,y-.11),polar(g,d,y+.11),polar(a,d,y+.11),25)
        f.face(blue,polar(a,d,y+.11),polar(g,d,y+.11),polar(g,d-.23,y+.11),polar(a,d-.23,y+.11),25)
      }
    }
  }
  for(let i=0;i<60;i++){
    const a=i*turn/60+.014
    const y=9.12+1.34*Math.cos(3*a+.21)+.52*Math.cos(5*a-.82)
    const d=r+.15-(y-4.08)*.056
    if(f.coarse){
      const m=.0068
      f.face(blue,polar(a-m,r+.24,4.04),polar(a+m,r+.24,4.04),polar(a+m,d+.11,y),polar(a-m,d+.11,y),25)
    }else f.line(polar(a,r+.16,4.04),polar(a,d,y),.248,blue,.265)
    if(near){
      f.line(polar(a,d,y),polar(a,d-.46,y+.13),.233,steel)
      f.line(polar(a,r-.18,3.69),polar(a,r+.76,3.69),.24,shade)
      f.line(polar(a,r+.74,3.59),polar(a,r+.74,4.22),.132,steel)
    }
  }
}

function rail(f,from,to){
  const [x,y,z]=from,dx=to[0]-x,dy=to[1]-y,dz=to[2]-z
  const at=(k,h)=>[x+k*dx,y+dy*k+h,z+k*dz]
  f.line(at(0,1.035),at(1,1.035),.068,steel)
  if(f.far)return
  const n=Math.ceil(Math.hypot(dx,dz)/1.54)
  for(let i=0;i<=n;i++)f.line(at(i/n,0),at(i/n,1.05),.052,steel)
  if(!f.coarse)f.line(at(0,.53),at(1,.53),.041,steel)
}

function head(f){
  f.box(0,28.41,-.57,11.97,2.17,8.61,0xdadad6,0xc5c3b8)
  for(const x of [-3.64,3.64])for(const z of [-1.51,1.51]){
    f.box(x,30.58,z,3.61,1.58,2.36,pale,0xe2e3e0)
    if(f.coarse)continue
    f.box(x,30.58,z,3.74,.19,2.52,shade)
    f.box(x,32.13,z,3.69,.088,2.42,edge,pale)
    for(const i of [-1,1])f.box(x,30.69,z+i*1.19,.071,1.45,.051,steel)
  }
  if(f.far)return
  for(const x of [-5.91,5.91])rail(f,[x,30.58,-4.78],[x,30.58,3.65])
  rail(f,[-5.91,30.58,3.65],[5.91,30.58,3.65])
  rail(f,[-5.91,30.58,-4.78],[-2.22,30.58,-4.78])
  rail(f,[.95,30.58,-4.78],[5.91,30.58,-4.78])
}

// The tower stands outside the vessel. Only its measured ground stand
// blocks the apron. Neither the upper gallery nor the pipe spans do.
function stair(b,p,f){
  const l=-4.01,r=.12,a=-29.02,d=-22.9,top=30.58
  for(const x of [l,r])for(const z of [a,d]){
    f.box(x,2.12,z,.21,top-1.99,.21,steel)
    if(!f.far)f.box(x,2.54,z,.52,1.26,.52,concrete)
  }
  if(!f.far)b.at(p.x,0,p.z,-p.angle,()=>b.hit((l+r)*.5,(a+d)*.5,r-l+.29,d-a+.29))
  for(let k=0;k<=10;k++){
    const y=3.48+k*2.71,z=k%2?d-.59:a+.59
    if(k===10)f.box((l+r)*.5,y-.24,(a+d)*.5,r-l+.3,.24,d-a+.3,steel,pale,true)
    else f.box((l+r)*.5,y-.17,z,r-l,.17,1.23,shade,steel,true)
    if(!k)continue
    const h=y-2.71
    for(const x of [l,r]){
      f.line([x,y,a],[x,y,d],.14,steel)
      f.line([x,y,k%2?d:a],[x,h,k%2?a:d],.11,steel)
    }
    for(const v of [a,d]){
      f.line([l,y,v],[r,y,v],.127,steel)
      if(!f.far)f.line([k%2?r:l,y,v],[k%2?l:r,h,v],.106,steel)
    }
    const x=k%2?-3.2:-1.92,from=k%2?a+1.17:d-1.17,to=k%2?d-1.17:a+1.17
    f.line([x,h-.08,from],[x,y-.08,to],.15,shade,1.07)
    if(f.coarse)continue
    const count=16,depth=(to-from)/count
    for(let j=0;j<count;j++)f.box(x,h+2.71*(j+1)/count-.083,from+(j+.5)*depth,1.07,.083,Math.abs(depth)+.024,steel)
    rail(f,[x-.52,h,from],[x-.52,y,to])
  }
  // Handrail and vertical process risers on the east side.
  for(const x of [-.88,-.42])f.line([x,3.22,d-.43],[x,31.01,d-.43],.29,edge)
  f.box(-.626,30.32,-13.88,3.17,.26,18.49,steel,pale,true)
  for(const x of [-2.11,.88]){
    f.line([x,29.89,-23.07],[x,29.89,-4.75],.181,shade)
    if(f.far)continue
    rail(f,[x,30.58,-23.07],[x,30.58,-4.75])
    for(let k=0;k<15;k++){
      const z=-23.05+1.22*k
      f.line([x,k%2?29.89:30.38,z],[x,k%2?30.38:29.89,z+1.22],.092,steel)
    }
  }
  for(const x of [-.84,-.39]){
    f.line([x,30.94,-23.26],[x,30.94,-3.59],.27,edge)
    f.line([x,30.94,-3.59],[x,30.57,-3.59],.27,steel)
  }
}

export function cementDome(b,p){
  const f=frame(b,[p.x,p.z,p.angle],0)
  if(b.level===1)f.coarse=true
  shell(b,p)
  head(f)
  stair(b,p,f)
  return true
}
