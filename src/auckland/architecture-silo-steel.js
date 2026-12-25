// Plate edges, service stairs and galleries on the Onehunga bins.
// The same orientation is shared by the storage rows and transfer links.
import {frame} from './architecture-frame.js'
const rail=0x818481,steel=0x9a9f9c,galv=0xb9bdb9

function guard(f,a,c){
  const n=Math.ceil(Math.hypot(c[0]-a[0],c[2]-a[2])/1.32)
  const point=(k,y)=>[a[0]+(c[0]-a[0])*k,a[1]+(c[1]-a[1])*k+y,a[2]+(c[2]-a[2])*k]
  f.line(a,c,.129,rail)
  if(f.coarse)return
  for(const h of [.56,1.02])f.line(point(0,h),point(1,h),.052,steel)
  for(let i=0;i<=n;i++)f.line(point(i/n,0),point(i/n,1.04),.054,galv)
}

// The outer stringer sweeps through measured azimuths on the drum.
// Keep a flat landing at the conveyor and hand the second flight over
// to the upper walkway at the top of the wider shoulder.
export function binStairs(b,p,upper=false){
  const {x,z,r,angle}=p
  const f=frame(b,[x,z,angle],0)
  const at=(a,d,h)=>[(r+d)*Math.cos(a),h,-(r+d)*Math.sin(a)]
  function flight(a,c,y,t){
    const n=Math.ceil(Math.abs(c-a)*(r+.5)/(f.far?1.51:f.coarse?.83:.49))
    for(let j=0;j<n;j++){
      const point=(k,d,h=0)=>at(a+k*(c-a)/n,d,y+k*(t-y)/n+h)
      const A=point(j,.023),B=point(j,.85),C=point(j+1,.85),D=point(j+1,.023)
      const plate=(a,b,c,d)=>f.face(rail,a,b,c,d)
      // The camera often sees the underside of a flight from the yard.
      // Keep a reverse face under the treads on the single-sided material.
      plate(B,C,D,A)
      plate(A,D,C,B)
      if(f.far)continue
      f.line(B,C,.153,rail,.094)
      f.line(point(j,.85,.97),point(j+1,.85,.97),.057,galv)
      if(j%2===0)f.line(B,point(j,.85,.982),.052,steel)
      if(f.coarse)continue
      if(y===t)continue
      for(let k=0;k<2;k++){
        const t0=j+k*.5,t1=t0+.5,step=(t-y)/(2*n)
        const left=point(t0,.017,step),right=point(t0,.832,step)
        const x=point(t1,.017),z=point(t1,.832)
        if(c<a){
          f.face(galv,left,x,z,right)
          f.face(steel,point(t0,.832),point(t0,.017),left,right)
        }else{
          f.face(galv,right,z,x,left)
          f.face(steel,point(t0,.017),point(t0,.832),right,left)
        }
      }
    }
  }
  if(upper){
    flight(6.12,5.45,28.57,33.09)
    flight(5.45,5.21,33.09,33.09)
    flight(5.21,4.51,33.09,36.97)
  }else{
    flight(4.07,6.08,10.47,18.82)
    flight(6.08,6.72,18.82,18.82)
    flight(6.72,8.53,18.82,28.31)
    f.box(3.94,18.66,-2.48,1.34,.19,3.22,rail,galv,true)
    guard(f,[4.61,18.85,-4.07],[4.61,18.85,-.86])
    guard(f,[3.28,18.85,-4.07],[3.28,18.85,-2.60])
  }
}

function riser(f,a,c,w){
  // Open treads, a pair of side stringers and continuous handrails.
  const multi=Math.abs(a[0]-c[0])>.01
  const point=(k,d=0)=>[a[0]+(c[0]-a[0])*k+(multi?0:d),a[1]+(c[1]-a[1])*k,a[2]+(c[2]-a[2])*k+(multi?d:0)]
  for(const d of [-w/2,w/2])guard(f,point(0,d),point(1,d))
  const n=f.coarse?1:Math.ceil((c[1]-a[1])/.216)
  const d=Math.hypot(c[0]-a[0],c[2]-a[2])/n
  if(f.coarse)f.line(a,c,.11,rail,w)
  else for(let j=0;j<n;j++)f.box(...point((j+.5)/n),multi?d:w,.047,multi?w:d,rail,galv,true)
}

export function loadingHouse(b,p,f){
  // Door and two flights visible from the footbridge, separate from
  // the bins' suspended conveyor. Only the low part blocks a walker.
  const y=p.base
  f.box(.04,9.63,6.224,1.02,2.27,.11,0x494c49)
  f.box(.04,9.66,6.286,.87,2.14,.055,0x2e3435)
  f.box(.04,9.49,6.91,1.76,.17,1.62,steel,galv,true)
  f.box(.04,6.57,9.38,1.76,.15,1.14,steel,galv,true)
  for(const d of [-.81,.89]){
    guard(f,[d,9.65,6.21],[d,9.65,7.71])
    f.line([d,6.62,7.62],[d,9.53,7.62],.108,rail)
  }
  guard(f,[-.85,6.73,9.92],[.92,6.73,9.92])
  guard(f,[.92,6.73,8.83],[.92,6.73,9.92])
  riser(f,[.04,6.71,8.87],[.04,9.59,7.64],1.22)
  riser(f,[-4.96,y+.045,9.38],[-.82,6.67,9.38],1.02)
  for(const u of [-.75,.84]){
    f.line([u,y-.43,9.38],[u,6.58,9.38],.133,steel)
    f.line([u,6.53,6.18],[u,6.53,9.85],.152,rail)
  }
  b.at(p.x,0,p.z,-p.angle,()=>{
    b.hit(-3.6,9.38,2.9,1.09)
    for(const u of [-.75,.84])b.hit(u,9.38,.156,.156)
  })
  // The west wall overhangs the plinth. Bridge the visible underside.
  f.box(-.03,6.035,0,17.82,.142,12.45,0x958e80,steel,true)
  for(const v of [-1,1]){
    const windows=v===1?[-4.34,2.03,6.29]:[-7.26,-3.92,-.42,3.12,6.79]
    for(const u of windows){
      f.box(u,10.61,v*6.21,1.39,.94,.074,0xaba99e)
      for(const d of [-.317,.317])f.box(u+d,10.76,v*6.265,.553,.675,.046,0x4d5959)
      f.box(u,10.54,v*6.285,1.51,.102,.141,steel)
    }
    for(const u of [-8.73,-1.89,8.59])f.line([u,5.96,v*6.227],[u,13.15,v*6.227],.132,steel)
    if(!f.coarse)for(let u=-8.46;u<8.81;u+=.307){
      const z=v*6.205
      f.line([u,6.207,z],[u,13.09,z],.028,0xc9c7bc)
    }
  }
}
