import {loaderSite} from './architecture-loader-plan.js'
import {aisle,back} from './architecture-eastport-plan.js'

const steel=0x888f91,flash=0xbfc1bd,dark=0x505859
// Approximate the five raised noses at each end. The measured islands
// narrow at the tips. Preserve a margin round all three mapped aisles.
const entry=[[-66.45,.69,3.58],[-61.08,.682,3.61],[-55.96,.865,3.634],[-50.84,.63,3.606],[-45.14,.92,3.566]]
const exit=[[-65.99,.75,3.65],[-60.57,.702,3.638],[-55.34,.807,3.608],[-50.37,.57,3.65],[-45.29,.81,3.662]]

function island(f,b,x,r,y,line,d){
  const foot=line(x)-.052*d,end=d<0?2.741:1.621
  const neck=end-r
  const q=[[-r,0]]
  const n=f.coarse?4:8
  for(let k=0;k<=n;k++){
    const a=Math.PI*k/n
    q.push([-r*Math.cos(a),neck+r*Math.sin(a)])
  }
  q.push([r,0])
  if(d<0)q.reverse()
  const centre=[x,y,foot+d*neck*.45]
  for(let j=0;j+1<q.length;j++){
    const P=(k,h)=>[x+q[k][0],h,foot+d*q[k][1]]
    const a=h=>P(j,h),c=h=>P(j+1,h)
    const h=f.coarse?y:y-.084
    f.face(0xaaa99d,a(2.76),c(2.76),c(h),a(h),22)
    if(!f.coarse)f.face(0xd8d3bc,a(h),c(h),c(y),a(y))
    f.face(0xcbc9bd,centre,a(y),c(y),null,22)
  }
  f.face(0xcbc9bd,centre,[x+d*r,y,foot],[x-d*r,y,foot],null,22)
  // Two contacts taper with the nose. No collision across the yard.
  const [u,v,a]=loaderSite.axis
  b.at(u,0,v,-a,()=>{
    b.hit(x,foot+d*(neck+.34*r)/2,2*r,neck+.34*r)
    b.hit(x,foot+d*(neck+.67*r),1.317*r,.66*r)
  })
}

// The fourth lowered strip has no mapped through way or barrier.
// Keep the wall closed and infer the finish of the metal infill.
function servicePanel(f,line,d){
  const x=d>0?-48.24:-48.36
  const post=(a,h,t)=>[a,h,line(a)+d*t]
  const panel=(l,r,lo,hi,col,t)=>f.face(col,post(x+d*l,lo,t),post(x+d*r,lo,t),
    post(x+d*r,hi,t),post(x+d*l,hi,t),25)
  panel(-1.847,1.847,2.95,8.464,0x9fa5a4,.037)
  for(const sign of [-1,1]){
    const at=(y,t)=>post(x+sign*1.89,y,t)
    f.line(at(2.94,.07),at(8.52,.07),.164,steel)
    f.line(at(2.95,.152),at(4.44,.152),.093,0xc09650)
  }
  f.line(post(x-2.05,8.51,.126),post(x+2.05,8.51,.126),.24,dark,.317)
  for(let i=0;i<=7;i++){
    const h=3.535+i*.677
    panel(-1.814,1.814,h,h+.037,0x747d7d,.055)
  }
  panel(-1.813,1.813,3.11,3.57,0x797f7e,.059)
}

export function thresholds(b,f,line,d){
  if(f.far)return
  for(const [x,r,h] of d>0?exit:entry)island(f,b,x,r,h,line,d)
  if(!f.coarse)servicePanel(f,line,d)
}

// OSM loading_dock ref 1, 2, 3. Plain numerals only. Their plate
// proportions and this position above the approach are estimates.
function laneNumber(f,line,j){
  const x=aisle(j,line(-55))
  const P=(a,h,t)=>[x-a,h,line(x-a)-t]
  const quad=(u,v,w,h,col,t)=>f.face(col,P(u,v,t),P(w,v,t),P(w,h,t),P(u,h,t))
  quad(-.341,8.251,.341,9.069,0x424f55,.061)
  const segments=[[-.021,8.409,.057,8.929],[-.15,8.877,.15,8.95],[-.15,8.622,.15,8.693],
    [-.15,8.37,.15,8.442],[.077,8.683,.15,8.879],[.077,8.437,.15,8.638],[-.15,8.433,-.077,8.625]]
  for(const k of [[0],[1,2,3,4,6],[1,2,3,4,5]][j])quad(...segments[k],0xf0ebd8,.074)
  if(!j)f.strip(P(-.106,8.825,.077),P(.005,8.903,.077),.075,0xf0ebd8,[0,0,-1])
}

export function frontage(f,lip,recess){
  // Both high cheek plates return almost to the canopy edge. The main
  // fascia folds up above the lower roof and down below its soffit.
  for(const [x,w] of [[-66.902,.364],[-43.401,.208]]){
    const a=lip(x),c=recess(x)
    f.box(x,8.884,(a+c)*.5,w,4.036,c-a+.061,0xb5b7b3,flash,true)
  }
  const P=(x,y,t)=>[x,y,lip(x)-t]
  f.face(0xaaafac,P(-43.334,8.068,0),P(-66.76,8.068,0),P(-66.76,9.27,0),P(-43.334,9.27,0),25)
  if(f.far)return
  for(const h of [8.091,9.263])f.line(P(-66.76,h,.039),P(-43.332,h,.039),.097,steel,.167)
  for(let j=0;j<3;j++)laneNumber(f,lip,j)
  if(f.coarse)return
  for(let j=1;j<9;j++){
    const x=-66.72+2.583*j,z=recess(x)-.041
    f.line([x,9.021,z],[x,12.91,z],.038,0x929994)
    f.line(P(x,8.13,.021),P(x,9.21,.021),.026,steel)
  }
  for(const x of [-66.41,-61.85,-56.36,-50.91,-44.92]){
    const z=recess(x)-.145
    f.box(x,8.92,z,.204,.36,.242,steel)
    f.line([x,8.74,back(x)],[x,8.74,lip(x)],.111,steel)
  }
}
