import {frame} from './architecture-frame.js'

const steel=0x878f8d,rail=0xc1c5bf,paint=0xe0e1d8
const polar=(a,d,h)=>[d*Math.cos(a),h,d*Math.sin(a)]

// The replacement long-run roof is octagonal over a circular shell.
// Keep a narrow folded transition over the concrete. Both meshes use
// the same eight corners and peak, including the distant silhouette.
export function octagon(f,p,n){
  const {lip,peak,r}=p,step=Math.PI/4,start=.283
  const at=k=>polar(start+step*k,15.7,lip+.034)
  for(let j=0;j<8;j++)f.face(p.tint,at(j+1),at(j),[0,peak,0],null,27)
  const edge=a=>15.7*Math.cos(step*.5)/Math.cos(((a-start+Math.PI*2)%step)-step*.5)
  for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,g=2*Math.PI*(i+1)/n
    const A=polar(a,r,lip),B=polar(g,r,lip)
    const C=polar(g,edge(g),lip+.035),D=polar(a,edge(a),lip+.035)
    if(edge((a+g)*.5)<r)f.face(steel,B,A,D,C,25)
    else f.face(steel,A,B,C,D,25)
  }
  if(f.far)return
  for(let j=0;j<8;j++){
    const left=at(j),right=at(j+1)
    f.line(left,[0,peak+.09,0],.085,rail)
    f.line(left,right,.13,steel)
    if(f.coarse)continue
    const count=6
    const point=(k,h)=>[left[0]+(right[0]-left[0])*k/count,lip+h,left[2]+(right[2]-left[2])*k/count]
    for(let k=0;k<count;k++)f.line(point(k,.02),point(k,.92),.045,steel)
    for(const y of [.49,.92])f.line(point(0,y),point(count,y),.046,steel)
  }
  // Raised rectangular cover near the west eave. The field of adjacent
  // cells, measured roughly 0.8 m above the roof, determines its height.
  const h=lip+1.06
  f.box(-12.25,h-1.09,4.29,2.29,1.08,3.7,steel,rail)
  f.box(-12.25,h,4.29,1.51,.096,1.86,paint)
  for(const u of [-13.5,-11.08]){
    for(const v of [2.35,6.25])f.line([u,h-.48,v],[u,h+.53,v],.052,steel)
    f.line([u,h+.53,2.35],[u,h+.53,6.25],.056,steel)
  }
}

const flights={
  4159850:[.42,1.86],4159856:[.42,1.86],
  4159852:[3.35,1.92],4159854:[3.35,1.92],4159858:[3.35,1.92]
}

// Interpolate between measured returns on the outside of the vessel.
// Keep the underside clear of obstacles except at the foot of the run.
function flight(b,f,p,start,end){
  const {x,z,r,lip}=p
  const d=r+.92
  const foot=b.ground(x+d*Math.cos(start),z+d*Math.sin(start))+.055
  const n=f.coarse?20:Math.round((lip-foot)/.198)
  const point=(t,u,h=0)=>polar(start+(end-start)*t/n,r+u,foot+(lip-foot)*t/n+h)
  for(let k=0;k<n;k++){
    const i=point(k,.08),j=point(k,1.07),m=point(k+1,1.07),q=point(k+1,.08)
    const panel=(a,c,d,e)=>f.face(steel,a,c,d,e,25)
    if(f.coarse){
      panel(i,j,m,q)
      panel(q,m,j,i)
    }else{
      const rise=(lip-foot)/n,L=point(k,.08,rise),R=point(k,1.07,rise)
      if(start>end){
        panel(L,R,m,q)
        panel(i,j,R,L)
      }else{
        panel(R,L,q,m)
        panel(j,i,L,R)
      }
      if(start>end)panel(j,i,q,m)
      else panel(i,j,m,q)
    }
    if(k%4===0||f.coarse){
      const last=Math.min(n,k+(f.coarse?1:4))
      if(k%8===0&&!f.coarse){
        f.line(point(k,-.071,-.41),point(k,.99,-.071),.109,steel)
        f.line(point(k,-.077,-.064),point(k,1.07,-.064),.123,rail)
      }
      f.line(j,point(last,1.07),.155,steel,.094)
      f.line(j,point(k,1.07,1.02),.049,rail)
      for(const h of [.53,1.02])f.line(point(k,1.07,h),point(last,1.07,h),.045,paint)
    }
  }
  const landing=frame(b,[x,z,start],foot)
  landing.box(r+.55,-.28,0,1.26,.295,.71,0x868679,0xb6b5a8)
  for(const u of [r+.117,r+1.04])landing.box(u,.015,0,.143,.055,.32,steel)
  const deck=frame(b,[x,z,end],lip)
  deck.box(r+.47,-.1,0,1.43,.19,1.85,steel,rail,true)
  for(const v of [-.68,.68])deck.line([r-.12,-.91,v],[r+1.06,-.17,v],.115,steel)
  for(const u of [-.89,.89])deck.line([r+1.13,-.11,u],[r+1.13,.98,u],.057,rail)
  deck.line([r+1.13,.98,-.89],[r+1.13,.98,.89],.056,paint)
  const a=point(0,.54),c=point(2.11*n/(lip-foot),.54)
  b.hit(x+(a[0]+c[0])*.5,z+(a[2]+c[2])*.5,Math.hypot(a[0]-c[0],a[2]-c[2]),1.07,
    Math.atan2(a[2]-c[2],c[0]-a[0]))
}

function railRing(f,r,y,n,high=false){
  for(let j=0;j<n;j++){
    const at=(k,h=0)=>polar(k*2*Math.PI/n,r,y+h)
    if(!high){f.line(at(j),at(j+1),.073,steel);continue}
    f.line(at(j,-.014),at(j,1.02),.055,rail)
    for(const h of [.526,1.02])f.line(at(j,h),at(j+1,h),.046,paint)
  }
}

export function wiri(b,p,id,f){
  const arc=flights[id]
  if(!arc||f.far)return
  flight(b,f,p,...arc)
  const {lip,r,peak}=p
  if(!f.coarse){
    railRing(f,r-.161,lip+.068,42,true)
    for(const t of [.21,.68])railRing(f,r*t,peak-(peak-lip)*t+.049,36)
    for(const a of [arc[1],arc[1]+.59]){
      f.line(polar(a,r*.21,peak-(peak-lip)*.21+.042),polar(a,r-.12,lip+.086),.061,rail)
    }
  }
}
