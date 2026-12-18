// Hamilton Beach Reserve. The upper fence is green-stained timber,
// changing to a stainless return around the bend above the beach.
// The grip mesh and fixings are geometry only at walking distance.
import {beachHalf as w,beachCorners,beachStairs} from './coastal-hamilton-level.js'
import {shade} from '../mesh.js'

const timber=0x5d6356,cap=0x777c69,stainless=0xa9ada9

function boards(b,point,run,index,grip){
  const wood=shade(0x746753,.878+(index*7%11)*.026)
  const ring=(h,side=w+.031)=>[point(0,-side,h),point(1,-side,h),point(1,side,h),point(0,side,h)]
  const corners=ring(0),bottom=ring(-.114)
  const u=index*.311+run,v=index*.311
  b.face('lookoutDeck',wood,...corners,[v,0,u,0,u,1.6,v,1.6])
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.face('paint',0x594f42,corners[i],bottom[i],bottom[j],corners[j],null,[.97,.62,.62,.97])
  }
  if(b.level===2)return
  b.face('paint',0x483f34,...bottom.reverse())
  if(!grip)return
  const strip=(t,q,a,c,h,col)=>b.face('paint',col,point(t,a,h),point(q,a,h),point(q,c,h),point(t,c,h))
  strip(.032,.952,-.596,.596,.003,0x5c594d)
  strip(.915,.952,-.599,.599,.004,0x333732)
  if(b.level)return
  for(let i=-14;i<=14;i++)strip(.032,.924,i*.04-.004,i*.04+.004,.005,0x383a34)
  const n=Math.round(.89*run/.04)
  for(let i=0;i<n;i++){
    const t=.049+.868*i/n
    strip(t,t+.007/run,-.596,.596,.0056,0x383a34)
  }
  for(const sign of [-1,1]){
    const p=point(.845,sign*.656,.003)
    b.disc(p[0],p[1],p[2],.018,0x97978c,'metal',6)
  }
}

function guard(b,a,c,metal,spacing=1.23){
  const dx=c[0]-a[0],dz=c[2]-a[2],d=Math.hypot(dx,dz)
  const at=(f,h)=>[a[0]+dx*f,a[1]+(c[1]-a[1])*f+h,a[2]+dz*f]
  const n=Math.ceil(d/spacing)
  const kind=metal?'metal':'paint'
  const beam=(h,size,col,depth=size)=>b.line(...at(0,h),...at(1,h),size,depth,col,kind)
  beam(-.139,.317,metal?0x595d58:0x555146,.119)
  if(metal)b.pipe(at(0,1.008),at(1,1.008),.027,stainless,kind,.027,b.level?5:8)
  else beam(1.008,.081,cap,.115)
  if(b.level<2){
    b.hit((a[0]+c[0])*.5,(a[2]+c[2])*.5,d+.047,metal?.061:.102,Math.atan2(-dz,dx))
    if(metal){
      for(const h of [.233,.489,.745])b.pipe(at(0,h),at(1,h),.012,stainless,kind,.012,5)
    }else{
      beam(.166,.092,timber)
      beam(.899,.082,timber)
      const count=Math.ceil(d/(b.level?.288:.127))
      for(let i=0;i<count;i++){
        const t=(i+.5)/count
        b.box(...at(t,.534),.041,.746,.042,timber)
      }
    }
  }
  for(let i=0;i<=n;i++){
    const f=i/n,[x,y,z]=at(f,0)
    const bottom=Math.max(y-1.481,Math.min(y-.29,b.ground(x,z)-.046))
    if(metal)b.pipe([x,bottom,z],[x,y+1.027,z],.028,stainless,'metal',.028,b.level?5:8)
    else b.box(x,(bottom+y+.984)*.5,z,.102,y+.984-bottom,.102,timber)
  }
}

export function hamiltonSteps(b){
  if(!b.covers(beachCorners[0][0],beachCorners[0][1]))return
  for(const [i,[x,z,h]] of beachCorners.entries()){
    boards(b,(t,v,r)=>[x+w-2*w*t,h+r,z+v],w*2,i,false)
    const side=i?1:-1
    guard(b,[x+side*w,h,z-w],[x+side*w,h,z+w],!!i)
    guard(b,[x-w,h,z-side*w],[x+w,h,z-side*w],!!i)
  }
  for(const [id,s] of beachStairs.entries()){
    const world=(t,v,h=0)=>{
      const [x,z]=s.at(t,s.vertical?-v:v)
      return [x,s.floor(t,false)+h,z]
    }
    const count=s.n||1
    for(let j=0;j<count;j++){
      const point=(u,v,r)=>{
        const p=world((j+u)/count,v)
        if(s.n)p[1]=s.floor((j+.5)/count)
        p[1]+=r
        return p
      }
      boards(b,point,s.len/count,j+id,!!s.n)
      if(s.n){
        const rise=(s.h-s.y)/s.n
        b.face('paint',0x5a5041,point(0,-w,.001),point(0,w,.001),point(0,w,rise),point(0,-w,rise))
      }
    }
    for(const side of [-1,1]){
      const first=id===0?.256:0
      guard(b,world(first,w*side),world(1,w*side),s.metal||id===8&&side===1)
    }
  }
}
