// Ostend Domain clubhouse, Waiheke. LINZ 2024 elevation survey and
// registered views listed in scripts/auckland/ostend-club.md.
import {frame} from './architecture-frame.js'
import {facade} from './architecture-survey-wall.js'
import {ostendService} from './architecture-ostend-store.js'
import {clubAxis,isClub,ostendStore,veranda} from './architecture-ostend-plan.js'
import {sportBank} from './night-lamps-sport.js'
import {groundAt} from './streetscape-height.js'

const [x,z,angle]=clubAxis,c=Math.cos(angle),s=Math.sin(angle)
const point=(u,v)=>[x+u*c-v*s,z+u*s+v*c]
const boards=0x374959,trim=0x363837,cream=0xd3d3c9,post=0xe4e6e1,gutter=0x3d4246
const deck=0x827c71,rim=0x757268,foot=0x494944,paint=0x6a3933
const slope=v=>5.02+.21302*v,back=v=>8.188-.2245*v,lean=(v,u)=>8.27-.21566*v+.02525*u
const gable=3.168/(.21302+.2245)
const roofLeft=.865,roofRight=29.425,front=-.554,rear=13.58
const monitor=4.418,glass=4.856,start=10.33,end=22.94

function wall(b,u,v,a,d,body=boards){
  const [x,z]=point(u,v),[X,Z]=point(a,d),w=Math.hypot(X-x,Z-z)
  return facade(b,{x,z,w,nx:(z-Z)/w,nz:(X-x)/w},{
    kind:7,frame:trim,trim,base:veranda.board,body,material:'siding',salt:60,hall:true
  })
}

// Each run describes actual openings between sections of weatherboard.
// The returns and soffits of the two dark entrances stop at recesses.
function elevation(w,l,r,bottom,top,lights){
  let a=l
  for(const [u,v,sill,head,n] of lights){
    w.fill(a,u,bottom,top)
    const recess=(a,d,y,h,k)=>{
      w.fill(a,d,y,h,k,0x15181b,'paint',[.3,.24,.15,.14])
      if(!w.far)w.band(a,d,y-.019,y+.053,.055,k,0x8a8377,false)
    }
    w.window(u,v,bottom,head,{sill,top,lights:n,door:!n,alcove:!n,
      depth:n?.106:.693,meeting:.37,insert:n?undefined:recess})
    if(!w.far)for(const t of [u,v])w.band(t-.021,t+.021,sill-.018,head+.012,.023,0,trim,false)
    a=v
  }
  w.fill(a,r,bottom,top)
}

function clubhouse(b,f){
  const l=.99,r=29.29,v=13.33,d=veranda.back
  const parking=wall(b,0,v,1,v),field=wall(b,0,d,-1,d)
  elevation(parking,l,r,1.55,back(v)-.077,[
    [3.4,5.35,2.62,4.91,0],[14.11,16.03,3.27,4.58,2],[17.83,19.66,2.64,4.95,0],
    [21.26,22.16,3.64,4.54,1],[26.9,28.32,3.31,4.56,2]
  ])
  parking.band(5.43,6.27,2.711,4.705,.111,0,0x696e72)
  parking.fill(23.2,25.85,3.46,4.64,.014,0xa6b3b3)
  if(!f.coarse){
    parking.band(24.08,24.73,3.827,4.218,.057,0,0xe9ebe9)
    parking.fill(24.123,24.681,3.918,4.174,.064,0x384966,'paint')
    for(const u of [5.38,21.12,21.53,28.61]){
      f.line([u,4.979,13.35],[u,4.88,13.617],.086,gutter)
      f.box(u,4.811,13.627,.144,.097,.091,0x898984,0xa4a7a0,true)
    }
    for(const u of [10.75,12.22])f.box(u,2.493,13.428,.069,2.558,.082,trim)
    // Clumps in the short planted gap between the car parks.
    for(const [i,u] of [8.27,8.91,9.65,10.22,10.87,11.24,11.68,12.24,12.73,13.02].entries()){
      const [X,Z]=point(u,i%2?13.73:14.013)
      b.crowns.push({x:X-b.ox,z:Z-b.oz,y:groundAt(b,X,Z)+.088,
        key:4265028+i,form:i<4?'fescue':'sedge',deck:true,h:i%2?.623:.474,rx:.553,rz:.443,
        dx:0,dz:0,light:6.871,hue:i<4?[1.16,1.06,.762]:[.873,.924,.839]})
    }
  }
  elevation(field,-r,-l,1.55,slope(d)-.077,[
    [-28.85,-27.1,3.22,4.71,2],[-25.43,-24.04,3.22,4.68,2],[-22.47,-20.8,3.22,4.67,2],
    [-20.03,-18.43,veranda.board,4.8,0],[-17.79,-16.5,3.22,4.49,2],[-15.64,-13.91,3.22,4.47,2],
    [-13.47,-11.93,3.22,4.47,2],[-10.13,-8.36,3.22,4.6,2]
  ])
  const left=wall(b,l,0,l,1),right=wall(b,r,0,r,-1),eave=back(v)-.077
  left.fill(d,v,1.55,eave)
  elevation(right,-v,-d,1.55,eave,[
    [-10.6,-9.74,3.61,4.6,1],[-8.53,-5.52,3.32,4.71,3],[-3.93,-2.78,3.32,4.71,1]
  ])
  left.poly([[d,eave],[v,eave],[gable,slope(gable)-.077],[d,slope(d)-.077]])
  right.poly([[-v,eave],[-d,eave],[-d,slope(d)-.077],[-gable,slope(gable)-.077]])
  // Smaller separate service annex, including its 2.5% cross fall.
  const a=-7.78,h=-.54,t=8
  wall(b,a,v,h,v).poly([[0,1.49],[h-a,1.49],[h-a,lean(v,h)-.077],[0,lean(v,a)-.077]])
  wall(b,h,t,a,t).poly([[0,1.49],[h-a,1.49],[h-a,lean(t,a)-.077],[0,lean(t,h)-.077]])
  wall(b,a,0,a,1).poly([[t,1.49],[v,1.49],[v,lean(v,a)-.077],[t,lean(t,a)-.077]])
  wall(b,h,0,h,-1).poly([[-v,1.49],[-t,1.49],[-t,lean(t,h)-.077],[-v,lean(v,h)-.077]])
}

function sheets(b,f,colour){
  function pitch(l,t,r,d,h,leading,trailing,tint=colour){
    const p=(u,v)=>[u,h(v,u),v],q=(u,v)=>[u,h(v,u)-.097,v]
    f.face(tint,p(l,t),p(l,d),p(r,d),p(r,t),27)
    f.face(0x858484,q(l,t),q(r,t),q(r,d),q(l,d))
    if(leading)f.face(gutter,p(l,t),p(r,t),q(r,t),q(l,t))
    if(trailing)f.face(gutter,p(r,d),p(l,d),q(l,d),q(r,d))
    f.face(cream,p(l,d),p(l,t),q(l,t),q(l,d))
    f.face(cream,p(r,t),p(r,d),q(r,d),q(r,t))
  }
  // The rear plane continues up to the clerestory. No ridge,
  // horizontal cap or extra front slope passes through the lights.
  pitch(roofLeft,front,roofRight,glass,slope,true,false)
  pitch(roofLeft,glass,start,gable,slope,false,false)
  pitch(end,glass,roofRight,gable,slope,false,false)
  pitch(roofLeft,gable,roofRight,rear,back,false,true)
  pitch(start,monitor,end,gable,back,true,false)
  // Preserve the hall's signed swatch and use the colour difference
  // between the two back slopes in the same aerial exposure.
  pitch(-7.89,7.87,-.418,rear,lean,true,true,colour-0x040612)
  const d=glass,y=slope(d)-.077,h=back(d)-.077
  elevation(wall(b,0,d,-1,d,cream),-end,-start,y,h,[
    [-22.72,-19.85,6.134,6.87,3],[-19.52,-16.74,6.134,6.87,3],
    [-16.41,-13.66,6.134,6.87,3],[-13.37,-10.55,6.134,6.87,3]
  ])
  wall(b,start,0,start,1,cream).poly([[d,y],[gable,slope(gable)-.077],[d,h]])
  wall(b,end,0,end,-1,cream).poly([[-d,y],[-d,h],[-gable,slope(gable)-.077]])
  const flue=0x777e81
  postSection(f,25.21,1.976,5.38,6.92,.094,.094,flue)
  postSection(f,25.21,1.976,6.92,7.077,.13,.13,trim)
  f.box(.91,6.45,7.3,.131,.623,.131,flue)
  if(!f.coarse){
    f.box(15.145,4.755,-.465,roofRight-roofLeft,.1,.088,post,post,true)
    f.box(15.145,4.984,13.579,roofRight-roofLeft,.094,.181,gutter,gutter,true)
  }
}

// One continuous grain coordinate across each planked surface.
// Keep the measured height and bottom fascia at every detail level.
function planks(b,f){
  return (u,y,v,w,h,d,body,top,count)=>{
    if(f.far)return f.box(u,y,v,w,h,d,body,top,true)
    const a=u-w/2,r=u+w/2,t=v-d/2,j=v+d/2
    const corners=[[a,t],[a,j],[r,j],[r,t]]
    const at=z=>corners.map(([x,v])=>[x,z,v])
    f.shell(at(y),at(y+h),body)
    f.face(body,[a,y,t],[r,y,t],[r,y,j],[a,y,j])
    const points=corners.map(([u,v])=>{
      const [x,z]=point(u,v)
      return [x,y+h,z]
    })
    const uv=corners.flatMap(([x,z])=>[(z-t)*count*.142/d,x])
    b.face('lookoutDeck',top,...points,uv)
  }
}

function picnic(f,hit,wood,l,r,z){
  const w=r-l,u=(r+l)*.5
  hit(u,z,w,1.423)
  wood(u,3.39,z,w,.066,.682,paint,0x895043,5)
  for(const s of [-1,1]){
    wood(u,3.026,z+s*.586,w,.05,.25,paint,0x815044,2)
    const x=u+s*(w*.5-.257)
    f.box(x,2.946,z,.096,.08,1.394,paint)
    for(const d of [-1,1])f.line([x,2.688,z+d*.433],[x,3.409,z+d*.208],.102,paint,.077)
    if(!f.coarse)f.line([x,2.989,z],[x-s*.494,3.404,z],.087,paint,.069)
  }
}

function boardsAndSteps(b,f,hit){
  const wood=planks(b,f)
  const {board,edge,back,left,right,first,last,tread,rise}=veranda
  const w=right-left,mid=(left+right)*.5
  wood(mid,board-.242,(edge+back)*.5,w,.242,back-edge,rim,deck,34)
  f.box(mid,1.78,(edge+back)*.5+.352,w-.354,board-2.022,back-edge-.714,foot)
  wood((left-.418)*.5,1.78,6.52,left+.418,.867,13.46,rim,deck,95)
  if(!f.coarse)f.box(mid,board-.084,edge-.011,w,.066,.024,0x948f84)
  for(let j=1;j<=3;j++){
    const y=board-j*rise,v=edge-(j-.5)*tread
    wood((first+last)*.5,1.867,v,last-first,y-1.867,tread,foot,deck,2)
    if(!f.coarse)f.box((first+last)*.5,y-.055,v-tread*.5,last-first,.056,.031,0x918c7b)
  }
  for(const [v,y,t] of [[edge+.05,board,3.537],[edge-3*tread+.026,board-3*rise,3.148]])
    f.box(first,y,v,.062,t-y,.065,cream)
  for(const h of [0,.186])f.line([first,3.537-h,edge+.05],[first,3.148-h,edge-3*tread+.026],.069,cream)
  hit(first,edge-1.5*tread,.066,3.06*tread)
  for(const u of [1.14,4.26,7.36,10.44,13.5,16.55,19.52,22.74,25.93,29.08]){
    f.box(u,board,-.21,.102,2.21,.106,post)
    hit(u,-.21,.102,.106)
  }
  picnic(f,hit,wood,9.04,13.55,-1.661)
  picnic(f,hit,wood,16.84,20.81,-1.859)
  picnic(f,hit,wood,22.14,23.97,-1.887)
}

function postSection(f,u,v,y,h,r,t,colour){
  const n=f.coarse?6:12
  const p=(z,r,i)=>[u+r*Math.cos(2*Math.PI*i/n),z,v+r*Math.sin(2*Math.PI*i/n)]
  for(let j=0;j<n;j++){
    f.face(colour,p(y,r,j),p(h,t,j),p(h,t,j+1),p(y,r,j+1),25)
    f.face(colour,[u,h,v],p(h,t,j+1),p(h,t,j),null,25)
  }
}

function floodlight(b,f,hit){
  const heads=[]
  const u=22.94,v=-6.11,metal=0x51595c
  hit(u,v,.408,.408)
  f.box(u,1.837,v,.413,.322,.406,0x8b8c84)
  postSection(f,u,v,2.139,18.882,.117,.068,metal)
  f.box(u,18.872,v,2.62,.077,.109,metal,metal,true)
  for(const a of [u-1.07,u,u+1.07]){
    const [x,z]=point(a,v-.193)
    heads.push({x,z,y:18.865})
    f.box(a,18.932,v,.632,.175,.737,0x434949,metal,true)
    f.face(0xc0c3b9,[a-.292,18.975,v-.496],[a+.292,18.975,v-.496],
      [a+.292,18.773,v+.11],[a-.292,18.773,v+.11])
  }
  sportBank(b,1.837,Math.PI-angle,heads)
}

export function ostendClub(b,r){
  const store=ostendStore(r)
  if(store)return ostendService(b,store)
  if(!isClub(r))return false
  const f=frame(b,clubAxis,0)
  const hit=(u,v,w,d)=>{
    if(!f.far)b.hit(...point(u,v),w,d,-angle)
  }
  clubhouse(b,f)
  sheets(b,f,r[5])
  boardsAndSteps(b,f,hit)
  floodlight(b,f,hit)
  return true
}
