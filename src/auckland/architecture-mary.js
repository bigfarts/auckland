// Timber Gothic aisles, transepts and gabled porches at St Mary's.
// The alternating pale motifs are part of the tiled archSlate material.
import {front,west,east,face,grade,trim,forecourt,gothic,sanctuaryDoor,
  warm,cool,cream} from './architecture-church-parts.js'
import {line} from './architecture-shop-parts.js'

const white=0xf2ede1,shadow=0x887f6d,lead=0x464a49,stone=0xb39c83
function timber(b,x,width,eave,peak=eave){
  const w=width*.5
  trim(b,x,-.096,width,.936,.159,stone)
  trim(b,x,.382,width,.152,.214,white)
  trim(b,x,2.195,width,.113,.169,cream)
  trim(b,x,eave-.169,width,.182,.146,warm)
  if(peak>eave){
    for(const sign of [-1,1]){
      b.line(x+sign*(w+.127),eave-.037,.123,x,peak+.119,.123,.248,.301,white)
      if(b.level===2)continue
      b.line(x+sign*(w+.011),eave-.293,.136,x,peak-.193,.136,.09,.109,shadow)
      const inset=.655*w,under=eave+(peak-eave)*.314-.231
      b.line(x+sign*inset,under,.158,x+sign*inset,eave-1.124,.158,.154,.116,white)
      b.line(x+sign*inset,eave-.423,.128,x+sign*(inset-.72),under-.129,.128,.12,.124,cool)
    }
    trim(b,x,peak-.746,.183,1.897,.257,warm)
    if(!b.level)b.box(x,peak+.101,.171,.269,.273,.282,white)
  }
  if(b.level===2)return
  const n=Math.ceil(width/(b.level===0?.382:.724))
  for(let i=0;i<=n;i++){
    const u=i/n,top=eave+(peak-eave)*(1-Math.abs(2*u-1))-.236
    const a=x+width*(u-.5)
    b.box(a,(top+.317)*.5,.054,.087,top-.317,.116,white,'paint',.584)
    if(peak>eave&&!b.level){
      const y=eave+(peak-eave)*(1-Math.abs(2*u-1))-.482
      if(u>.101&&u<.899)b.box(a,y,.13,.157,.297,.133,cream)
    }
  }
}
function lites(b,x,y,h,n,w){
  const span=w/n
  for(let i=0;i<n;i++){
    const u=x+span*(i+.5-n*.5)
    gothic(b,u,y,.192,span-.186,h,1,white)
    if(b.level===0){
      b.box(u,y+h*.344,.318,.047,h*.712,.061,cool)
      line(b,u,y+h*.716,.338,span-.172,.044,lead)
    }
  }
  trim(b,x,y-.078,w+.176,.128,.321,cream)
}
function gable(b,w,h,peak,n=3){
  timber(b,0,w,h,peak)
  const d=Math.min(4.551,w*.638)
  lites(b,0,2.392,h-2.984,n,d)
  if(peak-h>3.054)lites(b,0,h+.156,(peak-h)*.548,2,1.449)
  for(const sign of [-1,1]){
    const u=sign*(w*.5-.228)
    trim(b,u,(h+.291)*.5,.241,h-.193,.247,warm)
    if(b.level===2)continue
    const a=u-sign*.281
    b.line(a,2.193,.196,a,h-.128,.196,.076,.079,cream)
    b.line(a,h-.95,.118,a-sign*.518,h-.186,.118,.098,.115,white)
  }
}
function aisle(b,w,h,n){
  timber(b,0,w,h)
  for(let j=0;j<n;j++){
    const x=w*((j+.5)/n-.5)
    lites(b,x,2.358,h-2.974,2,2.161)
    if(b.level>1)continue
    const a=x-w/(2*n)
    trim(b,a,(h+.369)*.5,.138,h-.339,.231,white)
    if(j%2===1&&!b.level)b.pipe([a-.177,.329,.155],[a-.177,h,.155],.054,cool,'paint',.054,7)
    for(const sign of [-1,1]){
      const u=x+sign*1.39
      b.line(u,h-.566,.123,u+sign*.262,h-.162,.123,.097,.159,warm)
    }
  }
  b.box(0,h-.082,.148,w,.204,.256,cool)
}
function entrance(b,w,h,peak){
  timber(b,0,w,h,peak)
  const y=grade(b,0,.614)+.463
  sanctuaryDoor(b,0,y,.248,2.032,2.973,cream,0x694031)
  if(w>7)for(const s of [-1,1])lites(b,2.589*s,1.289,1.637,2,1.615)
  for(const s of [-1,1]){
    const u=s*1.568
    b.box(u,1.516,.763,.151,3.216,.143,white)
    b.line(u,2.261,.726,u,3.072,.083,.119,.127,white)
    b.line(u,2.414,.891,u-s*.633,3.133,.891,.124,.144,white)
    b.line(u,2.981,1.011,0,4.318,1.011,.173,.187,warm)
    const end=s*1.742
    const a=s>0?[0,4.389,.083]:[end,2.883,.083]
    const c=s>0?[end,2.883,.083]:[0,4.389,.083]
    b.face('archSlate',lead,a,[a[0],a[1],1.093],[c[0],c[1],1.093],c)
  }
  b.hit(0,.449,3.293,1.084)
}
export function saintMary(b){
  face(b,-.018,11.888,west,()=>gable(b,7.911,6.705,10.391))
  face(b,2.928,25.451,west,()=>aisle(b,19.129,6.081,5))
  face(b,1.708,38.368,west,()=>gable(b,6.867,7.116,11.939,3))
  face(b,21.439,20.095,east,()=>aisle(b,30.813,6.111,8))
  face(b,16.542,40.971,east,()=>aisle(b,10.914,8.096,3))
  face(b,12.082,.031,front,()=>entrance(b,9.018,3.429,5.935))
  face(b,12.178,4.532,front,()=>{
    for(const s of [-1,1]){
      b.line(s*4.491,8.013,.153,0,14.481,.153,.251,.314,white)
      trim(b,s*3.627,7.011,.178,3.567,.251,warm)
    }
    lites(b,0,6.407,4.194,3,3.236)
  })
  face(b,5.257,4.953,front,()=>lites(b,0,2.365,3.243,2,2.171))
  face(b,18.847,4.681,front,()=>lites(b,0,2.366,3.214,2,2.19))
  face(b,12.207,48.395,0,()=>gable(b,8.331,8.674,12.781,4))
  face(b,4.699,41.823,0,()=>{
    timber(b,0,5.946,7.11)
    lites(b,0,2.348,3.519,2,2.23)
  })
  face(b,17.963,35.514,0,()=>lites(b,0,2.33,3.084,2,2.21))
  for(const [x,z,w,yaw] of [[2.519,7.926,4.961,front],[1.449,15.855,2.906,0]]){
    face(b,x,z,yaw,()=>{
      timber(b,0,w,6.513)
      lites(b,0,2.347,3.456,2,1.976)
    })
  }
  forecourt(b,4.872,-4.736,18.115,.164,0xb7b3a6,1.691)
  forecourt(b,-7.149,-4.082,5.014,-1.115,0xb7b3a6,1.842)
}
