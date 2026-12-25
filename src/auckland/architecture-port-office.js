import {frame} from './architecture-frame.js'
import {joinedGables} from './architecture-joined-gables.js'
import {cargo,cargoOffice} from './architecture-port-office-plan.js'
import {windows,shopPanels} from './architecture-port-cladding.js'

const {hall,centre,front,back,steep,hip,leanTo,stair}=cargo
const dark=0x42494a,zinc=0x9fa39f,steel=0x6e7576,light=0xc9c9c4
const sides=[-1,1]

// Close the free edge with a folded fascia and retain the overhang.
// The smaller lean-to projects at the end. The high west cover rises
// steeply above it and sits on a different wall line.
function fold(f,q,x,z,u,v,d){
  const dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
  const at=(x,z,w,y)=>{
    const a=x-w*dz/len,b=z+w*dx/len
    return [a,q.height(a,b)-y,b]
  }
  const row=dy=>[at(x,z,0,dy),at(u,v,0,dy),at(u,v,d,dy),at(x,z,d,dy)]
  const top=row(0),bottom=row(.112)
  f.face(q.tone,...top.slice().reverse(),27)
  f.face(steel,...bottom,25)
  for(let j=1;j<=3;j++){
    const k=(j+1)%4
    f.face(zinc,bottom[k],bottom[j],top[j],top[k],25)
  }
}

function roof(f,b){
  for(const q of [hall,front,back]){
    if(q!==back)fold(f,q,q.right,q.top,q.left,q.top,.336)
    if(q!==front)fold(f,q,q.left,q.end,q.right,q.end,.315)
  }
  for(const q of [steep,hip])fold(f,q,q.left,q.top,q.left,q.end,.374)
  fold(f,leanTo,leanTo.left,leanTo.end,leanTo.right,leanTo.end,.298)
  const sheet=(q,x,z,w,d,tone)=>{
    const p=(a,c)=>[x+a*w*.5,q.height(x+a*w*.5,z+c*d*.5)+.026,z+c*d*.5]
    f.face(tone,p(-1,1),p(1,1),p(1,-1),p(-1,-1),25)
  }
  // Dark flush strips on the shoulders and two lighter repairs.
  for(let j=0;j<8;j++){
    const x=142.69+j*1.792
    sheet(front,x,-59.02,.916,1.679,0x87857f)
    sheet(back,x,-42.99,.875,2.774,0x77777a)
  }
  if(f.far)return
  for(const x of [143.93,148.75]){
    sheet(front,x,-58.658,1.04,2.53,0xc8c3b8)
    f.box(x,front.height(x,-58.565)-.095,-58.565,.445,.466,.422,zinc,light)
  }
  for(const q of [hall,centre]){
    const p=x=>[x,q.height(x,q.breaks[0](x)),q.breaks[0](x)]
    f.line(p(q.left),p(q.right),.133,light,.228)
  }
  for(let i=0;i<7;i++)
    sheet(hall,109.32+i*5.022,-45.795,.936,11.02,0xc6c0af)
  const [x,z,t]=cargo.axis
  b.at(x,0,z,-t,()=>{
    for(const u of [109.97,117.64,123.35,129.9,136.6]){
      for(const s of sides){
        const v=hall.breaks[0](u)+s*.846,y=hall.height(u,v)
        b.pipe([u,y-.096,v],[u,13.522,v],.244,steel,'metal',.291,8)
        b.pipe([u,13.41,v],[u,13.606,v],.387,light,'metal',.314,f.coarse?8:12)
      }
    }
  })
  // The high fitting just above the long south gutter appears in
  // both the aerial and a 10-return cluster well above the roof.
  f.box(131.13,11.72,-40.341,1.46,.276,.59,steel,zinc,true)
  for(const u of [130.616,131.636])f.box(u,10.05,-40.34,.092,1.72,.09,zinc)
}

// Sloping cover over the personnel openings, separate from the taller
// wall. The port is private. The door leaves remain closed.
function porch(f,l,r,z,s,h,d,g){
  const a=s<0?r:l,c=s<0?l:r,v=z+s*d
  const p=(x,y,edge)=>[x,h-(edge?g:0)-y,edge?v:z]
  f.face(0xa6a49b,p(a,0,true),p(c,0,true),p(c,0),p(a,0),27)
  f.face(steel,p(a,.094),p(c,.094),p(c,.094,true),p(a,.094,true),25)
  f.face(zinc,p(a,.094,true),p(c,.094,true),p(c,0,true),p(a,0,true),25)
  if(f.far)return
  for(const x of [l+.061,r-.061]){
    f.line(p(x,.061),p(x,.061,true),.109,zinc)
    f.line([x,h-g-.637,z],p(x,.124,true),.062,steel)
  }
}
function door(f,x,z,nx,nz,base){
  const p=(u,h,d)=>[x+nz*u+nx*d,base+h,z-nx*u+nz*d]
  const leaf=(w,a,h,d,tone)=>f.face(tone,p(-w,a,d),p(w,a,d),p(w,h,d),p(-w,h,d),25)
  leaf(.611,0,2.281,.069,dark)
  leaf(.533,.04,2.17,.082,0x878f8c)
  if(f.far)return
  leaf(.38,1.066,1.946,.094,dark)
  f.glass(0x405565,25,1,1,p(-.334,1.12,.105),p(.334,1.12,.105),
    p(.334,1.885,.105),p(-.334,1.885,.105),19)
  f.line(p(-.629,2.233,.128),p(.629,2.233,.128),.107,zinc,.186)
  for(const n of sides)f.line(p(n*.584,0,.093),p(n*.584,2.219,.093),.065,zinc,.117)
  if(!f.coarse)f.line(p(.418,.93,.155),p(.418,1.119,.155),.052,dark)
}

// A shallow metal cover extends over the narrow service strip. Both
// equipment pairs are lower than the adjacent roofs, at different levels.
function services(b,f){
  const p=(x,z,h=0)=>[x,5.023+.02756*(x-105.5)+.01371*(z+42)-h,z]
  const row=h=>[p(104.47,-40.21,h),p(hall.left,-40.21,h),p(hall.left,-44.04,h),p(104.47,-44.04,h)]
  const top=row(0),bottom=row(.069)
  f.face(steel,...top,27)
  f.face(dark,...bottom.slice().reverse(),25)
  for(const j of [0,2,3]){
    const k=(j+1)%4
    f.face(zinc,bottom[j],bottom[k],top[k],top[j],25)
  }
  if(f.far)return
  const [a,d,t]=cargo.axis
  function pair(x,z,v,h){
    b.at(a,0,d,-t,()=>b.hit(x,(z+v)/2,1.19,v-z+1.247))
    for(const i of [z,v]){
      f.box(x,2.666,i,1.19,h-2.666,1.247,zinc,light)
      f.box(x-.607,3.123,i,.043,h-3.232,1.054,dark)
      if(!f.coarse)for(let y=3.148;y<h-.159;y+=.112)f.box(x-.635,y,i,.045,.072,1.049,steel)
    }
  }
  pair(101.721,-49.87,-48.185,4.518)
  pair(103.849,-42.792,-41.233,4.222)
}

function walls(f){
  const {left,top,end}=hall
  // The north canopy is interrupted just before the two eastern bays.
  porch(f,141.51,145.39,top,-1,6.289,.945,.667)
  porch(f,146.49,150.23,top,-1,6.265,.898,.635)
  porch(f,143.53,146.31,end,1,5.864,1.138,.1855)
  door(f,107.34,top,0,-1,2.68)
  door(f,142.435,top,0,-1,2.68)
  door(f,149.26,top,0,-1,2.68)
  door(f,144.76,end,0,1,2.71)
  door(f,centre.right,-49.47,1,0,8.463)
  // Window divisions and glazing inferred from the narrow shadowed
  // bands below the high eaves and the low office entrances.
  windows(f,145.106,top,143.228,top,3.852,5.146,2)
  windows(f,148.556,top,146.673,top,3.852,5.146,2)
  windows(f,146.385,end,149.86,end,3.978,5.147,3)
  windows(f,151.023,end,154.409,end,3.978,5.147,3)
  for(let i=0;i<5;i++){
    const a=left+.499+6.893*i,c=a+5.843
    windows(f,c,top,a,top,9.031,9.74,5)
    windows(f,a,end,c,end,8.922,9.681,5)
  }
  if(f.far)return
  for(const z of [top-.144,end+.145]){
    // Drainage falls down the piers between the high lights.
    for(const x of [left+6.866,left+20.652,hall.right-.152]){
      f.box(x,2.592,z,.111,7.481,.142,zinc)
      if(!f.coarse)for(const h of [3.736,6.17,8.835])f.box(x,h,z,.139,.055,.174,steel)
    }
  }
}

// Two measured flights separated by a short level return. Only their
// low end and the service cabinets obstruct the ground walk. The upper
// platform is reached from inside the industrial building.
function stairway(b,f){
  const x=156.516,w=.605
  for(const [z,h,v] of [[-54.18,5.766,-53.58],[-49.96,8.463,-48.796]]){
    f.box(x,h-.145,(z+v)/2,2*w,.145,v-z,steel,light,true)
    if(!f.far)f.line([x+w,h+1.032,z],[x+w,h+1.032,v],.044,steel)
  }
  for(const i of [0,2]){
    const [z,h]=stair[i],[v,k]=stair[i+1]
    for(const d of sides){
      const u=x+d*w
      f.line([u,h-.061,z],[u,k-.061,v],.172,steel,.079)
      if(f.far)continue
      for(const dy of [.493,1.032])f.line([u,h+dy,z],[u,k+dy,v],.042,zinc)
      for(let j=0;j<=4;j++){
        const a=z+(v-z)*j/4,b=h+(k-h)*j/4
        f.line([u,b-.022,a],[u,b+1.055,a],.042,zinc)
      }
    }
    const n=f.coarse?1:i===0?16:15
    for(let j=1;j<=n;j++){
      const a=z+(v-z)*(j-1)/n,c=z+(v-z)*j/n,y=h+(k-h)*j/n,u=f.coarse?h:y
      f.face(light,[x-w,y,c],[x+w,y,c],[x+w,u,a],[x-w,u,a],25)
      if(!f.coarse)f.face(steel,[x+w,y-.075,a],[x-w,y-.075,a],[x-w,y,a],[x+w,y,a],25)
    }
  }
  if(f.far)return
  const [a,z,t]=cargo.axis
  b.at(a,0,z,-t,()=>{
    b.hit(x,-56.758,1.243,3.13)
    for(const v of [-54.052,-48.916])b.hit(x+w-.03,v,.079,.079)
  })
  for(const z of [-54.052,-48.916])f.box(x+w-.03,2.639,z,.079,(z< -52?5.766:8.463)-2.639,.079,steel)
  f.line([x+w,8.409,-48.83],[x+w,9.498,-48.83],.057,zinc)
  f.line([x-w,9.498,-48.83],[x+w,9.498,-48.83],.047,zinc)
}

export function portOffice(b,r){
  if(!cargoOffice(r))return false
  const f=frame(b,cargo.axis,0)
  f.panel=shopPanels(b,f,cargo)
  if(b.level===1)f.coarse=true
  joinedGables(f,cargo)
  roof(f,b)
  walls(f)
  services(b,f)
  stairway(b,f)
  return true
}
