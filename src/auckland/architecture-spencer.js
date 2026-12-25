// The lower wings run to square corners. The higher slabs stop on
// diagonal balcony fronts. Both share the same projecting window piers.
import {frame} from './architecture-frame.js'
import {towerWall,apartmentBay} from './architecture-tower-wall.js'
import {spencer,facePoint,wall,brow,bevel,inner,outer,first,rise,pent,deck,upper,roof,top,plant} from './architecture-spencer-plan.js'
import {spencerDeck,plate} from './architecture-spencer-deck.js'

const pale=0xcac0af,band=0xe3dccf,dark=0x565252,frameTint=0x404548,glass=0x455452
const slab=first+rise
function face(b,p,q,tone=pale){
  return towerWall(b,spencer,p,q,tone,frameTint)
}

// Repeating balconies with a solid central division on the paired bays.
// At a distance one continuous row retains the measured bay limits.
function balcony(b,w,base,k,paired){
  const d=w.e.w
  for(let j=base;j<15;j++){
    const y=first+j*rise,end=j===14?pent:y+rise
    const low=y+.152,high=end-.199
    w.fill(0,d,y,low,0,band)
    w.fill(0,d,high,end,0,0xb9ae9f)
    const seed=37*k+j
    if(paired&&b.level<2){
      const a=d*.5-.489,r=d*.5+.489
      apartmentBay(w,0,a,low,high,2,seed,1.251,glass,true)
      apartmentBay(w,r,d,low,high,2,seed+97,1.251,glass,true)
      w.fill(a,r,low,high,0,band)
    }else apartmentBay(w,0,d,low,high,paired?5:2,seed,1.251,glass,true)
  }
}
function slots(w,y,h,n,k,tone=pale){
  const pitch=w.e.w/n
  for(let i=0;i<n;i++){
    const l=pitch*i,r=l+pitch,a=l+pitch*.154,d=r-pitch*.154
    const sill=y+1.048,head=Math.min(h-.28,y+2.388)
    w.fill(l,r,y,sill,0,tone)
    w.fill(l,a,sill,head,0,tone)
    w.fill(d,r,sill,head,0,tone)
    w.fill(l,r,head,h,0,tone)
    apartmentBay(w,a,d,sill,head,2,k+i,.137,0x3b4243)
  }
}

function elevation(b,f,side){
  const point=(t,n=brow)=>facePoint(side,t,n)
  const panel=(l,r,n)=>face(b,point(l,n),point(r,n))
  const middle=panel(-inner,inner)
  const steps=[deck,first-rise*2,first-rise,first,slab]
  for(let j=0;j<3;j++)slots(middle,steps[j],steps[j+1],2,31*side+j*2)
  balcony(b,middle,0,side*6,true)
  for(const sign of [-1,1]){
    const p=sign<0?panel(-outer,-inner):panel(inner,outer)
    const foot=sign<0?panel(-wall,-outer,wall):panel(outer,wall,wall)
    const t=sign*outer
    const jamb=sign<0?face(b,point(t,wall),point(t)):face(b,point(t),point(t,wall))
    jamb.fill(0,jamb.e.w,deck,slab)
    const seed=48*side+(sign>0?21:0)
    for(let j=0;j<4;j++){
      const y=steps[j],end=steps[j+1]
      slots(foot,y,end,2,seed+2*j)
      slots(p,y,end,1,seed+j+10,0x95836b)
    }
    for(let j=1;j<15;j++){
      const y=first+j*rise,end=j===14?pent:y+rise
      slots(p,y,end,1,seed+11+j,j>=8?dark:0x97856e)
    }
    const ret=sign<0?panel(-bevel,-outer):panel(outer,bevel)
    balcony(b,ret,1,side*6+(sign>0?1:2),false)
    // The lip at the first corner terrace projects beyond the balustrade.
    const cut=bevel+brow-wall
    const lip=sign<0?panel(-wall,-cut,wall):panel(cut,wall,wall)
    lip.band(0,lip.e.w,slab,40.741,.018,-.198,pale,!f.far)
    lip.fill(0,lip.e.w,slab,40.741,-.199,pale)
    const jt=(a,n)=>point(sign*a,n)
    const soffit=[jt(outer,wall),jt(cut,wall),jt(bevel,brow),jt(outer,brow)]
    plate(f,soffit,slab,0xa19583,true)
  }
  const next=(side+1)%4
  const a=point(bevel),d=facePoint(next,-bevel,brow)
  const bevelWall=face(b,a,d)
  balcony(b,bevelWall,1,side*6+3,true)
  const cut=brow+bevel-wall
  plate(f,[point(cut,wall),point(wall,wall),facePoint(next,-cut,wall)],slab,0xadaca5)
}

function crown(b,f){
  plate(f,upper,pent,band)
  for(const [i,p] of roof.entries()){
    const w=face(b,p,roof[(i+1)%roof.length]),d=w.e.w
    if(d<1.95)w.fill(0,d,pent,87.704)
    else for(let k=0;k<2;k++){
      const lo=k?84.126:pent,end=k?87.704:84.126
      w.fill(0,d,lo,lo+.162,0,frameTint)
      w.fill(0,d,end-.197,end,0,frameTint)
      const n=d>9?2:1,margin=d<3?.133:.338
      w.fill(0,margin,lo+.162,end-.197)
      w.fill(d-margin,d,lo+.162,end-.197)
      for(let j=0;j<n;j++){
        const l=margin+(d-2*margin)*j/n,r=margin+(d-2*margin)*(j+1)/n
        apartmentBay(w,l,r,lo+.162,end-.197,Math.max(2,Math.round((r-l)/1.256)),
          263+i*5+k*2+j,.198,0x345458)
      }
    }
    w.fill(0,d,87.704,top)
    w.band(0,d,top-.075,top,.04,-.196,0x807b73,false)
    if(!f.coarse){
      const n=Math.round(d/1.427)
      for(let j=1;j<n;j++)w.fill(j*d/n-.012,j*d/n+.012,87.704,top-.076,.018,0x968b78)
    }
  }
  for(const [ring,lo,h,tint] of [[roof,87.704,top,0x968b80],[plant,87.704,91.325,0xebe9df]]){
    for(const [i,p] of ring.entries()){
      const q=ring[(i+1)%ring.length]
      const w=ring===roof?face(b,q,p,tint):face(b,p,q,tint)
      w.fill(0,w.e.w,lo,h,ring===roof?.196:0)
    }
  }
  plate(f,roof,87.704,0xd0cbc3)
  plate(f,plant,91.325,0xdadbd6)
  const box=(l,r,y,h,a,d,tone)=>{
    const points=[[l,d],[r,d],[r,a],[l,a]].map(p=>facePoint(0,...p))
    for(const [j,p] of points.entries()){
      const w=face(b,p,points[(j+1)%4],tone)
      w.fill(0,w.e.w,y,h)
    }
    plate(f,points,h,tone)
  }
  // Recessed plant with two banks of six fans. The aerial image is
  // displaced relative to the surveyed roof. Align on the recess.
  box(-10.942,-5.449,87.704,88.413,-6.15,3.527,0x858784)
  box(-9.322,-6.798,88.41,90.392,-4.986,2.841,0xa7a7a1)
  if(!f.far)for(let i=0;i<6;i++)for(const a of [-8.648,-7.462]){
    const [x,z]=facePoint(0,a,-4.049+i*1.186)
    if(f.coarse)f.box(x,90.392,z,.842,.196,.842,0x727878,0x484b49)
    else{
      const [u,v]=spencer.point(x,z)
      b.pipe([u,90.39,v],[u,90.57,v],.483,0x464b49,'metal',.483,10)
    }
  }
  const [x,z]=facePoint(0,2.172,.184)
  f.box(x,91.32,z,.103,5.883,.103,0xa9adad)
  f.box(x,97.185,z,.153,.078,.153,0xdfdfd4)
}

export function spencerTower(b,r){
  if(!spencer.unit(r))return false
  const f=frame(b,spencer.axis,0)
  spencerDeck(b,f)
  for(let i=0;i<4;i++)elevation(b,f,i)
  crown(b,f)
  return true
}
