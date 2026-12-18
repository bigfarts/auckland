// Mt Eden Methodist Church and Village Centre. Position, eaves and cross
// ridges follow NZ building outlines and the city surface-height survey.
// https://methodistcentral.org.nz/our-churches/mt-eden/
// https://commons.wikimedia.org/wiki/File:Mount_Eden_Methodist_Church_from_left.jpg
import {shade} from '../mesh.js'
import {gothic} from './architecture-church-parts.js'
import {pointedEntry} from './architecture-sanctuary.js'
import {elevation} from './architecture-elevation.js'
import {field,sill} from './architecture-public-foyer.js'
import {eden,edenRamp} from './architecture-public-walk.js'

const timber=0xede2c9,ivory=0xf3e8d3,trim=0x89694b,lead=0x454245
const ash=0xa69c88,slate=0x3c424e,red=0xaa322a,glass=0x3a4146,rock=0x817c74
const base=94.3
const nave=5.711,ridge=10.138,porch=3.561

function triangle(b,l,r,u,y,h,z){
  const uv=[y/3.4,l/2.4,y/3.4,r/2.4,h/3.4,u/2.4]
  b.face(b.level<2?'siding':'far',timber,[l,y-.021,z],[r,y-.021,z],[u,h,z],null,uv,[.861,.947,.674])
}
function roofRun(b,l,u,r,y,h,front,back,tone,stripes=false){
  const wing=(x,v)=>{
    const at=(s,z,d=0)=>[x+(v-x)*s,y+(h-y)*s+d,z]
    const piece=(a,c,d,col,id='paint')=>{
      const A=at(a,front,d),B=at(c,front,d),C=at(c,back,d),D=at(a,back,d)
      const width=Math.hypot(B[0]-A[0],B[1]-A[1]),depth=front-back
      const uv=[0,0,0,width,depth,width,depth,0]
      if(v>x)b.face(id,col,A,B,C,D,uv)
      else b.face(id,col,B,A,D,C,uv)
    }
    piece(0,1,0,tone,b.level>1?'far':'panTiles')
    if(stripes&&b.level<2){
      for(const t of [.245,.61])piece(t,t+.031,.024,0x78716c,'panTiles')
    }
    for(const z of [front,back]){
      b.beam(x,y,u,h,z,.137,.176,trim)
      if(!b.level)b.beam(x,y-.077,u,h-.077,z+.024,.041,.148,lead)
    }
    if(b.level<2)b.box(x,y-.059,(front+back)*.5,.154,.178,front-back,lead,'paint',.583)
  }
  wing(l,u);wing(r,u)
  b.box(u,h,(front+back)*.5,.174,.082,front-back+.166,lead)
}

function rose(b,x,y,z){
  const n=b.level?16:32
  const disk=(r,k,d)=>[x+r*Math.cos(k/n*Math.PI*2),y+r*Math.sin(k/n*Math.PI*2),z+d]
  for(let i=0;i<n;i++){
    b.face('paint',glass,[x,y,z],disk(.769,i,0),disk(.769,i+1,0))
    b.face('paint',trim,disk(.755,i,.069),disk(.874,i,.057),disk(.874,i+1,.057),disk(.755,i+1,.069))
    b.face('paint',timber,disk(.692,i,.096),disk(.773,i,.068),disk(.773,i+1,.068),disk(.692,i+1,.096))
    if(i%(n/8)===0){
      const [u,v]=disk(.714,i,.078)
      b.line(x,y,z+.065,u,v,z+.071,.05,.052,ivory)
    }
    if(!b.level)b.face('paint',ivory,disk(.163,i,.078),disk(.215,i,.079),disk(.215,i+1,.079),disk(.163,i+1,.078))
  }
}
function vent(b,x,y,z){
  field(b,x-.248,x+.248,y,y+.692,z,shade(trim,.503))
  for(let i=0;i<7;i++)sill(b,x,y+.036+i*.1,.491,.048,.067,trim,z+.027)
  for(const side of [-1,1]){
    sill(b,x+side*.262,y+.35,.061,.741,.085,trim,z+.05)
    b.beam(x+side*.265,y+.708,x,y+1.017,z+.051,.061,.065,trim)
  }
}
function finial(b,x,y,z){
  if(b.level>1)return
  const section=[[0,.243],[.236,.257],[.32,.199],[.992,.192],[1.106,.249],[1.171,.167],[1.919,.027]]
  for(let i=1;i<section.length;i++){
    const [a,w]=section[i-1],[c,r]=section[i]
    b.pipe([x,y+a,z],[x,y+c,z],w,i%3===2?trim:ivory,'paint',r,4,true)
  }
}
function steps(b){
  const a=eden,floor=a.deck-base
  b.box(0,floor-.46,a.front*.5,2*a.width,.92,a.front,0xc2bba9,'plaster',.716)
  for(let i=1;i<=a.stairs;i++){
    const y=floor-i*a.rise,z=a.front+i*a.going,w=2*(a.width+i*.061)
    b.box(0,y-.172,z-a.going*.5,w,.344,a.going,0xd2cabc,'plaster',.623)
    b.box(0,y-.017,z-.035,w+.015,.032,.068,ash)
  }
  if(!b.level)for(const sign of [-1,1]){
    const x=sign*2.183
    b.pipe([x,floor+.811,.012],[x,floor+.202,1.611],.019,lead,'paint',.019,7,true)
    b.pipe([x,floor-.688,1.611],[x,floor+.202,1.611],.018,lead,'paint',.018,7,false)
  }
}
function porchFace(b){
  const floor=eden.deck-base
  triangle(b,-2.632,2.632,0,porch,5.684,.003)
  pointedEntry(b,0,floor,.045,1.576,2.715,trim,red)
  for(const sign of [-1,1]){
    const u=sign*1.733
    gothic(b,u,floor+.682,.019,.661,2.062,1,trim)
    sill(b,u,floor+.651,.864,.099,.194,trim)
  }
  steps(b)
}
function naveFace(b){
  const v=-2.603
  field(b,-4.215,5.756,-.51,nave+.013,v,timber,'siding')
  triangle(b,-4.215,5.756,.184,nave,ridge,v)
  rose(b,.182,7.538,v+.064)
  vent(b,.184,8.645,v+.024)
  for(const [x,w] of [[-3.318,.973],[4.122,1.181]]){
    gothic(b,x,1.727,v+.052,w,3.19,1,trim)
    sill(b,x,1.653,w+.249,.116,.211,trim,v+.114)
  }
  if(b.level<2)for(const [x,z,d] of [[-4.104,-2.659,-1],[5.657,-2.703,1]]){
    b.box(x,2.684,z,.424,6.231,.436,ivory)
    for(const y of [.478,2.022,5.567])b.box(x,y,z,.524,.151,.528,trim)
    b.box(x+d*.166,2.894,z+.177,.088,5.718,.086,trim)
    b.box(x-d*.161,2.894,z+.177,.071,5.718,.086,trim)
    finial(b,x,5.615,z)
  }
}
function crossDoor(b){
  const high=nave
  triangle(b,-4.804,4.804,0,high,ridge,.016)
  vent(b,0,8.328,.061)
  const y=1.084
  pointedEntry(b,0,y,.057,1.627,2.869,trim,0x8d3830)
  for(const u of [-2.812,2.812]){
    gothic(b,u,1.748,.052,1.227,3.203,2,trim)
    sill(b,u,1.692,1.51,.142,.266,trim,.088)
  }
  accessRamp(b)
}
function accessRamp(b){
  const {side:r,end:d,start:l,level,going,rise,stairs}=edenRamp
  const a=edenRamp.base-base,h=level-base
  b.box(0,h-.531,d*.5,2*r,1.062,d,0x817c74,'plaster',.547)
  b.box(0,h-.036,d*.5,2*r,.072,d,0xbab7ae)
  const front=[l,a,d],top=[-r,h,d],back=[l,a,.025],high=[-r,h,.025]
  b.face('path',0xaca99c,front,top,high,back)
  b.face('plaster',0x817c74,[l,a-.51,d],[-r,a-.51,d],top,front)
  b.face('plaster',rock,[-r,a-.51,.025],[l,a-.51,.025],back,high)
  b.face('plaster',rock,[-r,h,.025],[-r,h,d],[-r,a-.51,d],[-r,a-.51,.025])
  for(let i=1;i<=stairs;i++){
    const y=h-i*rise,z=d+i*going
    b.box(0,y-.231,z-going*.5,2*r,.462,going,0xb8b3a8,'plaster',.626)
    b.box(0,y-.019,z-.029,2*r+.018,.035,.056,0x8d887c)
  }
  if(b.level>1)return
  for(const z of [.051,d-.027]){
    const count=8
    for(let i=0;i<=count;i++){
      const u=l+(-r-l)*i/count,y=a+(h-a)*i/count
      b.pipe([u,y,z],[u,y+.893,z],.018,lead,'paint',.018,7,true)
    }
    for(const y of [.419,.893])b.pipe([l,a+y,z],[-r,h+y,z],.022,lead,'paint',.022,7,false)
  }
  for(const sign of [-1,1]){
    const x=sign*r
    b.pipe([x,h+.896,d],[x,h+.896-stairs*rise,d+stairs*going],.024,lead,'paint',.024,8,true)
    for(const i of [0,2,4]){
      const z=d+i*going-.04,y=h-i*rise
      b.pipe([x,y,z],[x,y+.899,z],.019,lead,'paint',.019,7,false)
    }
  }
  b.pipe([r,h+.896,.018],[r,h+.896,d],.023,lead,'paint',.023,7,false)
}

function villageDoor(b){
  const l=-3.236,r=3.184,y=.452,h=3.757
  elevation(b,l,y,r,h,.067,16,318,glass,1,6,.628)
  for(let i=0;i<=6;i++){
    const x=l+(r-l)*i/6
    sill(b,x,(y+h)*.5,.097,h-y,.151,0x855633,.107)
  }
  sill(b,0,y+2.239,r-l,.099,.141,trim,.126)
  for(const x of [l-.184,r+.184]){
    b.box(x,2.325,.206,.289,4.37,.446,ivory)
    b.box(x,2.325,.408,.161,4.326,.056,0xc9b7a0)
  }
  const c=0xaa2626
  b.box(0,h+.219,.272,6.876,.735,.267,c)
  if(!b.level){
    b.label('Mt Eden Village Centre',0,h+.351,.418,5.866,.386,ivory,c,'vinyl')
    b.label('& METHODIST CHURCH',0,h+.068,.419,4.927,.235,ivory,c,'vinyl')
  }
  if(b.level<2){
    for(const s of [-1,1]){
      b.box(s*.148,1.54,.253,.043,.484,.052,ash)
      b.box(s*2.257,1.513,.184,.284,.289,.069,ash)
    }
  }
}

function wing(b,e,i,h,low){
  if(i===1||i===15)return
  const l=-e.w*.5,r=-l
  const g=t=>b.ground(e.cx+t*e.nz+.196*e.nx,e.cz-t*e.nx+.196*e.nz)-low
  const bottom=Math.min(-.43,g(l)-.49,g(0)-.49,g(r)-.49)
  const community=i>=6&&i<=11
  const tone=community?0xdedcd2:timber
  field(b,l,r,bottom,h,.004,tone,b.level<2?'siding':'far',[.627,.627,.928,.928])
  const belt=community?.362:.612
  field(b,l,r,bottom,belt,.017,community?0x787878:0xbeb095,'plaster')
  sill(b,0,belt,e.w,.095,.118,community?ash:trim,.038)
  for(const x of [l+.036,r-.036])sill(b,x,h*.5,.107,h,.104,community?ivory:trim,.034)
  if(i!==17&&i!==4&&i!==12)sill(b,0,h-.052,e.w,.11,.159,lead)
  if(i===17)porchFace(b)
  if(i===4)crossDoor(b)
  if(i===12)triangle(b,l,r,0,h,ridge,.017)
  if(i===2||i===14||i===12){
    const count=i===12?2:3
    for(let j=0;j<count;j++){
      const x=e.w*((j+.5)/count-.5)
      const span=i===12?1.294:1.118
      gothic(b,x,1.731,.051,span,3.238,i===12?2:1,trim)
      sill(b,x,1.692,span+.319,.121,.263,trim,.091)
    }
    sill(b,0,1.656,e.w,.118,.174,trim,.062)
  }
  if(i===6||i===10){
    // The village centre and the 19th-century chapel are a single
    // outline. The tall rear hall has a separate transverse ridge.
    const length=i===6?8.057:8.675
    const edge=i===6?l+length:r-length
    const left=i===6?edge:l,right=i===6?r:edge
    const n=4
    for(let j=0;j<n;j++){
      const x=left+(right-left)*(j+.5)/n
      elevation(b,x-.971,1.317,x+.971,3.699,.05,24,411+j,lead,1,2,.531)
      sill(b,x,1.276,2.184,.108,.193,ivory)
      for(const side of [-1,1])sill(b,x+side*.971,2.51,.086,2.391,.124,ivory)
    }
    if(i===6)b.at(l+length*.5,0,.033,0,()=>villageDoor(b))
  }
}

export function edenVillage(b,lines){
  for(const [i,e] of lines.entries()){
    const h=i<1||i>15?porch:i<=5||i>=12?nave:4.061
    b.at(e.cx,base,e.cz,e.yaw,()=>wing(b,e,i,h,base))
  }
  b.at(eden.x,base,eden.z,eden.yaw,()=>{
    roofRun(b,-2.717,0,2.717,porch,5.684,.113,-2.776,slate)
    roofRun(b,-4.335,.184,5.849,nave,ridge,-2.486,-19.647,slate,true)
    naveFace(b)
    b.at(7.112,0,-19.642,Math.PI*.5,()=>{
      roofRun(b,-4.907,0,4.907,nave,ridge,0,-12.405,slate,true)
    })
    b.at(10.431,0,-39.19,Math.PI*.5,()=>{
      roofRun(b,-7.218,0,7.145,4.061,10.161,0,-16.824,0x96999e)
      triangle(b,-7.169,7.097,0,4.061,10.161,-.058)
      b.at(0,0,-16.695,Math.PI,()=>triangle(b,-7.112,7.172,0,4.061,10.161,.017))
    })
    b.at(10.36,0,-28.274,Math.PI*.5,()=>{
      roofRun(b,-4.034,0,4.034,4.061,6.119,.047,-8.063,0x484744)
      triangle(b,-4.01,4.01,0,4.061,6.119,.018)
    })
    b.box(-1.881,4.021,-28.323,9.038,.114,8.015,0x696c6b,'roof')
    b.box(-.876,3.588,-46.927,4.043,1.078,2.762,0x737879,'plaster')
    if(b.level<2){
      for(const u of [-4.274,5.591]){
        b.box(u,5.729,-9.627,.123,.138,9.313,lead)
      }
      b.pipe([.13,ridge,-10.07],[.13,ridge+.415,-10.07],.107,lead,'paint',.094,8,true)
      b.pipe([.13,ridge+.41,-10.07],[.13,ridge+.511,-10.07],.167,lead,'paint',.031,8,true)
    }
  })
  return true
}
