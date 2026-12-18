// The Capitol, Balmoral. Fit the street wall, stepped fly tower,
// marquee and auditorium pitches to the classified BA31_1000_4250
// returns. The cinema occupies two polygons in the building release.
// https://www.dominionrd.co.nz/capitol-cinema
// https://www.heritage.org.nz/list-details/508/Listing
import {shade} from '../mesh.js'
import {capitol as p} from './architecture-public-capitol-plan.js'
import {field,plate,sill} from './architecture-public-foyer.js'
import {recess} from './architecture-recess.js'
import {inscription} from './architecture-public-capitol-type.js'
import {cinemaLamps} from './architecture-public-capitol-lights.js'
import {shopLevel} from './architecture-public-capitol-shop.js'

const stone=0xd0cec5,grey=0xaaa9a4,dark=0x56585a,cream=0xe2ded1,ash=0xbcb9af
const pale=0xe7e3d8,gold=0xd0a363,iron=0x454746,glass=0x697987,lead=0x817f7d
const zinc=0x86878a,soot=0x525352,concrete=0xb5b3a9
const {left,right,centre,front}=p

function light(b,x,a,t,w,n,m,z,colour=grey){
  const l=x-w/2,r=x+w/2
  field(b,l,r,a,t,z-.194,0x302f2c,'plaster')
  if(b.level>1)return
  const d=z-.137
  for(let i=0;i<n;i++){
    const lo=l+i*w/n
    const c=i%3===2?0x42413e:i%2?0x4a463f:0x363632
    field(b,lo,lo+w/n,a,t,d-.039,c)
    plate(b,lo+.016,lo+w/n-.016,a+.014,t-.014,d,glass)
  }
  for(let i=0;i<=n;i++)sill(b,l+i*w/n,(a+t)*.5,i===0||i===n?.079:.043,t-a,.083,colour,d+.029)
  for(let i=0;i<=m;i++)sill(b,x,a+(t-a)*i/m,w+.041,i===0||i===m?.078:.046,.084,colour,d+.031)
  for(const u of [l,r]){
    const p0=[u,a,z],p1=[u,t,z],q0=[u,a,z-.197],q1=[u,t,z-.197]
    b.face('plaster',ash,...(u===l?[q0,q1,p1,p0]:[p0,p1,q1,q0]),null,[.55,.79,.91,.79])
  }
  b.face('plaster',ash,[l,a,z+.092],[r,a,z+.092],[r,a,z-.21],[l,a,z-.21])
  b.face('plaster',ash,[l,t,z-.21],[r,t,z-.21],[r,t,z],[l,t,z])
  sill(b,x,a-.035,w+.14,.084,.23,ash,z-.009)
}
function wall(b,x,w,a,h,z,c=stone,d=.335){
  if(w<.001||h<a+.001)return
  if(!b.level)b.box(x,(h+a)/2,z-d/2,w,h-a,d,c,'plaster',.824)
  else field(b,x-w/2,x+w/2,a,h,z,c,'plaster')
}
function segment(b,l,r,a,h,z,c){
  wall(b,(l+r)*.5,r-l,a,h,z,c)
}
function outline(b,x,a,h,w,z,t=.139){
  const l=x-w/2,r=x+w/2
  for(const x of [l,r])sill(b,x,(a+h)/2,t,h-a+t,.211,cream,z+.026)
  for(const y of [a,h])sill(b,x,y,w,t,.214,cream,z+.027)
}
function sidePanel(b,k){
  const edge=k<0?centre-left:right-centre
  const axis=(l,r)=>k*(l+r)*.5
  const fill=(l,r,a,h,z,c=stone)=>wall(b,axis(l,r),r-l,a,h,z,c)
  const f=front
  fill(3.694,edge,53.111,54.793,f,stone)
  for(const [l,r] of [[3.694,4.704],[6.663,8.131]])fill(l,r,54.793,58.05,f,stone)
  light(b,k*5.6835,54.793,58.05,1.959,3,3,f)
  fill(3.694,8.131,58.05,59.988,f,stone)
  light(b,k*5.7925,59.988,61.192,3.903,6,2,f)
  for(const [l,r] of [[3.694,3.841],[7.744,8.131]])fill(l,r,59.988,61.192,f,stone)
  fill(3.694,8.131,61.192,62.243,f,stone)

  // The narrow openings in the outside piers sit in a higher plane.
  const q=f+.184
  for(const [l,r] of [[8.131,9.624],[10.04,edge]])fill(l,r,54.793,62.243,q,stone)
  fill(9.624,10.04,54.793,54.863,q)
  fill(9.624,10.04,57.896,59.948,q)
  fill(9.624,10.04,61.062,62.243,q)
  light(b,k*9.832,54.863,57.896,.416,1,3,q,dark)
  light(b,k*9.832,59.948,61.062,.416,1,1,q,dark)

  const t=f+.267
  for(const [l,r] of [[2.164,2.813],[3.081,3.694]])fill(l,r,54.092,58.232,t)
  fill(2.813,3.081,54.092,55.15,t)
  fill(2.813,3.081,57.586,58.232,t)
  light(b,k*2.947,55.15,57.586,.268,1,2,t,dark)
  fill(2.164,3.694,58.232,59.902,t,stone)
  fill(2.164,3.694,59.902,60.69,t-.083,ash)
  if(b.level>1)return
  for(const [x,y,r] of [[8.036,61.45,.167],[8.32,61.705,.078]]){
    sill(b,x*k,(y+54.784)/2,r,y-54.741,.209,cream,f+.119)
  }
  sill(b,5.921*k,59.881,4.273,.121,.238,cream,f+.131)
  sill(b,5.925*k,58.249,4.287,.098,.211,cream,f+.118)
  sill(b,5.904*k,58.147,4.214,.056,.131,lead,f+.073)
  sill(b,5.971*k,54.74,4.485,.141,.39,cream,f+.161)
  sill(b,6.063*k,54.625,4.668,.074,.18,grey,f+.07)
  sill(b,2.945*k,60.152,1.563,.226,.351,cream,t+.027)
  sill(b,2.945*k,60.536,1.135,.369,.351,cream,t-.074)
  sill(b,2.945*k,60.768,1.271,.118,.433,pale,t-.065)
  sill(b,2.942*k,58.686,1.656,.056,.133,ash,t+.023)
  b.pipe([2.942*k,59.123,t-.01],[2.942*k,59.123,t+.041],.292,grey,'plaster',.292,18)
  b.pipe([2.942*k,59.123,t+.039],[2.942*k,59.123,t+.055],.239,cream,'plaster',.231,16)
}
function crown(b){
  const l=left-centre,r=right-centre,w=r-l,x=(r+l)*.5
  const f=front
  // Return the plaster around the upper ribbon, central shallow niche
  // and stepped sign bands. Cornices are solid so they cast in low sun.
  segment(b,l,r,62.243,63.918,f+.184,stone)
  segment(b,-3.694,3.694,53.231,54.092,f+.174,stone)
  segment(b,-2.164,2.164,54.092,58.153,f-.01,cream)
  segment(b,-2.164,2.164,58.153,59.902,f+.268,stone)
  segment(b,-2.164,2.164,59.902,60.784,f+.142,ash)
  segment(b,-3.694,3.694,60.696,61.192,f-.171,dark)
  segment(b,-3.694,3.694,61.192,62.243,f,stone)
  for(const k of [-1,1])sidePanel(b,k)
  b.box(x,63.97,f-.137,w+.36,.117,1.59,lead,'metal')
  b.box(x,63.779,f+.21,w+.297,.259,.697,stone,'plaster')
  if(b.level>1)return
  const bounds={left:l,right:r,base:62.243,head:63.938,z:f+.191}
  recess(b,bounds,x,63.726,w,.113,.285,.533)
  for(const [y,width,d,depth,c] of [[63.574,.109,.302,.418,ash],[63.482,.054,.269,.244,cream],
    [62.407,.081,.24,.143,grey],[62.269,.164,.234,.204,cream]])
    sill(b,x,y,w,width,depth,c,f+d)
  for(const x of [-.592,.592])sill(b,x,60.997,.374,.417,.112,ash,f-.085)
  for(const [y,width,d,c] of [[59.846,.123,.474,cream],[59.742,.063,.39,grey],[58.212,.161,.413,cream],
    [59.627,.109,.327,cream],[58.395,.052,.373,ash]])sill(b,0,y,7.902,width,.213,c,f+d)
  for(const [y,width,d] of [[61.481,.171,.117],[61.752,.094,.195]])sill(b,0,y,16.774,width,.291,cream,f+d)
  outline(b,0,54.154,58.126,4.284,f+.003,.069)
  for(const k of [-1,1])sill(b,1.064*k,56.101,2.047,3.76,.041,pale,f+.063)
  const q=f+.189
  for(const sign of [-1,1]){
    const x=sign*3.085
    b.pipe([x,62.914,q],[x,62.914,q+.079],.416,shade(gold,.718),'metal',.419,24)
    b.pipe([x,62.914,q+.079],[x,62.914,q+.12],.362,gold,'metal',.348,24)
    if(!b.level)for(let i=0;i<16;i++){
      const t=Math.PI*i/8,u=Math.cos(t),v=Math.sin(t)
      b.beam(x+.264*u,62.914+.264*v,x+.352*u,62.914+.352*v,q+.126,.021,.022,bronze,'metal')
    }
  }
  inscription(b,'CAPITOL',0,62.94,q,4.72,.648)
  inscription(b,'CINEMA',0,59.047,f+.277,3.876,.53)
}
const bronze=0xa07a3a

function flank(b,x,lo,hi,h,sign){
  const w=hi-lo
  b.at(x,0,(hi+lo)/2,sign*Math.PI*.5,()=>{
    field(b,-w*.5,w*.5,46.2,h,0,concrete,'plaster',[.477,.519,.96,.984])
    if(b.level>1)return
    sill(b,0,h-.119,w+.103,.184,.237,grey)
    const count=Math.max(2,Math.round(w/4.5))
    for(let i=1;i<count;i++)sill(b,w*(i/count-.5),55.178,.273,2*(h-55.178)-.431,.146,ash)
    if(w>15){
      field(b,-w*.5,w*.5,48.228,51.04,.004,grey,'archBlock')
      for(const u of [-w*.5+1.573,w*.5-1.873]){
        field(b,u-.584,u+.584,49.259,52.316,.006,dark)
        sill(b,u,52.42,1.418,.083,.694,grey,.284)
      }
    }
  })
}
function shell(b){
  // The front and rear roof ridges step down above the seating rake.
  const l=-9.563,r=right,x=(l+r)/2,z=-37.55,m=-16.444,k=-10.251
  const roof=(d,e,h,t,c)=>{
    for(const s of [-1,1]){
      const u=s<0?l:r
      b.face('roof',c,[u,h,d],[u,h,e],[x,t,e],[x,t,d])
      if(b.level<2)b.box(u,h-.045,(d+e)/2,.167,.142,e-d,lead,'metal')
    }
    if(b.level<2)b.box(x,t,(d+e)/2,.202,.124,e-d+.073,lead,'metal')
  }
  roof(z,m,60.176,62.949,lead)
  roof(m,-1.81,61.873,64.711,zinc)
  b.face('plaster',ash,[r,60.175,z],[l,60.175,z],[x,62.949,z])
  b.face('plaster',ash,[r,61.873,m],[l,61.873,m],[x,64.711,m])
  b.face('plaster',ash,[l,61.873,-1.81],[r,61.873,-1.81],[x,64.711,-1.81])
  b.face('plaster',concrete,[r,46.2,z],[l,46.2,z],[l,60.176,z],[r,60.176,z])
  b.face('plaster',concrete,[r,60.078,m],[l,60.078,m],[l,61.873,m],[r,61.873,m])
  flank(b,l,z,m,60.176,-1)
  flank(b,l,m,k,61.873,-1)
  flank(b,r,z,m,60.176,1)
  flank(b,r,m,-1.281,61.873,1)
  flank(b,left,k,-1.231,62.463,-1)
  b.box((left+l)/2-1.278,53.101,(-19.526+k)/2,l-left-2.556,11.424,9.275,concrete,'plaster')
  b.box((left+l)/2-1.278,58.879,(-19.526+k)/2,l-left-2.424,.132,9.411,zinc,'roof')
  b.box((left+l)/2,57.111,(-1.89+k)/2,l-left,8.017,-1.89-k,ash,'plaster')
  b.box((left+l)/2,50.922,(-5.212+k)/2,l-left,5.763,-5.212-k,ash,'plaster')
  b.face('roof',lead,[left,61.117,k],[l,61.117,k],[l,63.916,-2.116],[left,63.916,-2.116])
  b.face('plaster',grey,[left,61.109,k],[left,61.109,-2.116],[left,63.916,-2.116])
  const cx=(left+right)/2,w=right-left
  b.box(cx,58.454,-1.74,w,10.967,.357,ash,'plaster')
  b.box(cx,62.894,-1.423,w,1.313,.553,grey,'plaster')
  b.box(cx,63.947,-1.421,w,.109,1.535,stone,'plaster')
  if(b.level>1)return
  for(const [u,v,h] of [[-.172,-28.833,62.359],[-3.221,-33.955,62.577],[-1.688,-11.833,64.492]]){
    b.pipe([u,h-.1,v],[u,h+.261,v],.307,lead,'metal',.264,9)
    b.pipe([u,h+.26,v],[u,h+.484,v],.366,grey,'metal',.209,9)
    b.pipe([u,h+.482,v],[u,h+.569,v],.224,zinc,'metal',.105,9)
  }
  b.pipe([4.886,62.876,-2.333],[4.886,66.396,-2.333],.061,lead,'metal',.043,7)
  b.pipe([4.886,65.627,-2.333],[4.886,66.433,-2.333],.144,grey,'paint',.131,8)
}
export function capitolCinema(b){
  b.at(p.x,0,p.z,-Math.atan2(p.s,p.c),()=>{
    shell(b)
    b.at(centre,0,0,0,()=>crown(b))
    shopLevel(b)
    cinemaLamps(b)
  })
  return true
}
