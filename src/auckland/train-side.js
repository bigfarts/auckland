import {Finish as f,Animation as move,paint,seal,glass,dark,ink,sides,reverseUV,
  steel,stainless,lightAlloy,decal,number,sideboard} from './train-body.js'
import {lining,ivory,navy,shell,yellow,gold,pinstripe,moulding,brushed,pole,rubber} from './train-palette.js'
import {access,badge,bike,doorPanel,emergency,instructions,destinationPlate,routePanel,networkMap,priority,travelNotice} from './train-labels.js'
import {amEnd,trailerEnd,doorWidth,trailerDoors,cabDoors,vestibule,highFloor} from './train-layout.js'
import {cabJoint} from './train-cab.js'

const rib=paint(0x7f898e,f.steel,.351,.372)
const jamb=paint(0x1d2229,0,.341)
const darkGlass=paint(0x24393d,0,.219,.354)
const brightButton=paint(0x6fcc59,f.button)
const lock=paint(0x343536,0,.44,.23)
const insideSeal=paint(0x636262,f.lining)
const well=doorWidth*.5+.047
const skin=1.38,inside=1.246
const bottom=1.681,top=2.797
const cabPanels=[
  [[-10.103,1.451],[-8.269,1.451]],
  [[-4.046,1.481],[-2.151,1.481],[-.235,1.481],[1.669,1.481]],
  [[5.713,1.526],[7.104,.571]]
]
const trailerPanels=[
  [[-9.963,1.438],[-8.116,1.438],[-6.494,.568]],
  [[-3.016,1.34],[-1.415,1.305],[1.415,1.305],[3.016,1.34]],
  [[6.494,.568],[8.116,1.438],[9.963,1.438]]
]
function panel(b,s,x,a,z,y,h,m){
  if(z>a&&h>y)b.side(x*s,(y+h)*.5,(a+z)*.5,z-a,h-y,m)
}

function flank(b,s,a,z,windows,marked,trailer){
  const x=skin*s
  const centre=(a+z)*.5,length=z-a
  const profile=[[.552,1.247],[.633,1.322],[.782,skin],[1.283,skin]]
  for(let i=b.near?1:2;i<profile.length;i++){
    const [y,x0]=profile[b.near?i-1:i===2?0:2],[y1,x1]=profile[i]
    b.face([[s*x0,y,a],[s*x1,y1,a],[s*x1,y1,z],[s*x0,y,z]],i===1?rib:lightAlloy)
  }
  if(b.near){
    for(const y of [.808,.928,1.051,1.172]){
      panel(b,s,skin+.004,a+.121,z-.134,y-.011,y+.021,rib)
      if(b.close)panel(b,s,skin+.006,a+.121,z-.134,y+.018,y+.032,lightAlloy)
    }
    panel(b,s,skin+.004,a,z,1.25,1.283,seal)
    if(b.close){
      for(const u of [a+.098,z-.098]){
        b.side(s*1.385,.954,u,.014,.496,rib)
        b.side(s*1.338,.63,u,.049,.123,stainless)
      }
      const u=z-.49
      b.side(s*1.397,1.103,u,.226,.123,decal,emergency)
    }
  }
  const low=!trailer||Math.abs(centre)>4.77?highFloor:vestibule
  if(b.near){
    panel(b,s,inside,a,z,low-.338,bottom,lining)
    panel(b,s,inside,a,z,top,3.207,ivory)
    panel(b,s,inside-.006,a,z,bottom-.071,bottom-.044,brushed)
  }
  panel(b,s,skin,a,z,1.283,bottom,navy)
  panel(b,s,skin,a,z,top,2.914,navy)
  panel(b,s,skin,a,z,2.914,3.144,shell)
  let last=a
  for(const [mid,w] of windows){
    const start=mid-w*.5,finish=mid+w*.5,y=(top+bottom)*.5
    panel(b,s,skin,last,start,bottom,top,navy)
    if(b.near){
      panel(b,s,inside,last,start,bottom,top,ivory)
      b.window(s,skin,inside,y,mid,w,top-bottom,.095,glass,jamb)
    }else b.side(x,y,mid,w,top-bottom,darkGlass)
    last=finish
  }
  panel(b,s,skin,last,z,bottom,top,navy)
  if(b.near)panel(b,s,inside,last,z,bottom,top,ivory)
  if(marked){
    b.side(s*1.389,3.026,marked,.777,.212,ink)
    b.side(s*1.397,3.026,marked,.734,.172,sideboard)
  }
}
function sideLabels(b,s,trailer){
  const z=trailer?0:8.052,y=trailer?1.883:2.514
  const d=trailer?1.758:1.17,x=1.401*s
  if(trailer){
    if(b.close){
      b.side(s*1.238,2.252,-.152,.191,.172,decal,reverseUV(priority))
      b.side(s*1.238,2.252,.112,.221,.172,decal,reverseUV(travelNotice))
    }
    // Painted continuation across the accessible centre car.
    const a=trailerDoors[1]-well-.033
    for(let i=0;i<4;i++)b.side(s*1.39,.816+i*.116,0,a*2,.082,navy)
    b.side(s*1.39,1.268,0,1.548,.694,navy)
    for(const v of [-1,1])for(let i=0;i<4;i++){
      b.face([[x,2.889,v*(.43+i*.083)],[x,.795,v*(1.275+i*.121)],
        [x,.795,v*(1.337+i*.121)],[x,2.889,v*(.474+i*.083)]],rib)
    }
  }else{
    b.face([[x,2.58,z-.137],[x,2.263,z+.399],[x,1.274,z+1.146],
      [x,1.274,z+1.017]],lightAlloy)
  }
  b.side(s*1.408,y,z,d,d,decal,badge)
  if(b.near){
    b.side(s*1.39,1.506,-(trailer?10.897:11.258),.834,.236,number)
    if(trailer)b.side(s*1.39,1.506,10.897,.834,.236,number)
  }
}
function driverDoor(b,s){
  const z=9.059
  panel(b,s,skin,8.589,cabJoint,.677,1.282,lightAlloy)
  panel(b,s,skin,8.589,cabJoint,1.282,3.144,navy)
  if(b.near)panel(b,s,inside,8.589,cabJoint,.988,3.21,lining)
  b.side(s*1.394,1.982,z,.723,2.109,jamb)
  b.side(s*1.401,1.468,z,.644,.99,steel)
  b.side(s*1.402,1.728,z,.643,.504,navy)
  b.side(s*1.407,2.482,z,.574,.899,darkGlass)
  if(!b.near)return
  b.side(s*1.415,2.465,z,.585,.041,ink)
  b.side(s*1.418,1.344,z+.171,.118,.151,lock)
  b.side(s*1.423,1.339,z+.179,.154,.052,stainless)
  for(const v of [z-.475,z+.455]){
    b.wire([[s*1.37,1.048,v],[s*1.446,1.092,v],
      [s*1.446,2.557,v],[s*1.37,2.59,v]],.021,pole)
    for(const h of [1.062,2.576])b.side(s*1.387,h,v,.083,.113,stainless)
  }
  b.box(s*1.316,.579,z,.175,.056,.742,dark)
  b.box(s*1.35,.599,z,.162,.023,.741,stainless)
}
function button(b,s,z,open){
  const y=open?1.782:2.318
  b.rod([s*1.402,y,z],[s*1.423,y,z],.047,lock,10)
  b.rod([s*1.422,y,z],[s*1.428,y,z],.034,open?brightButton:stainless,10)
}
function leaf(b,s,z,t,trailer){
  b.motion=t===1?move.plus:move.minus
  const a=z+t*.009,c=z+t*.753,m=(a+c)*.5
  const left=Math.min(a,c),right=Math.max(a,c)
  const x=1.398*s
  const yy=1.642,yt=2.731
  const w=.446,h=yt-yy
  const face=(p,q,l,r,m)=>panel(b,s,1.398,l,r,p,q,m)
  face(.784,yy,left,right,yellow)
  face(yt,3.081,left,right,yellow)
  face(yy,yt,left,m-w*.5,yellow)
  face(yy,yt,m+w*.5,right,yellow)
  if(!b.near){
    b.side(x,(yy+yt)*.5,m,w,h,darkGlass)
    b.side(x,.681,m,.744,.207,gold)
    b.motion=move.fixed
    return
  }
  b.window(s,1.398,1.332,(yy+yt)*.5,m,w,h,.011,glass,jamb)
  b.face([[x,.784,left],[x,.784,right],[s*1.327,.587,right],[s*1.327,.587,left]],gold)
  if(b.close){
    panel(b,s,1.332,left,right,.745,yy,ivory)
    panel(b,s,1.332,left,right,yt,3.091,ivory)
    panel(b,s,1.332,left,m-w*.5,yy,yt,ivory)
    panel(b,s,1.332,m+w*.5,right,yy,yt,ivory)
    b.box(s*1.357,1.932,a,.076,2.325,.019,seal)
    b.box(s*1.357,1.932,c,.076,2.325,.029,seal)
    b.side(s*1.325,2.874,m,.47,.136,decal,reverseUV(destinationPlate))
    b.side(s*1.326,2.773,z+t*.073,.077,.076,decal,
      reverseUV(s===t?networkMap.camera:networkMap.hearing))
    if(t===s)b.side(s*1.326,2.773,z+t*.667,.068,.072,decal,reverseUV(networkMap.door))
    const key=z+t*.086
    if(t===s){
      button(b,s,key,false)
      button(b,s,key,true)
      b.side(s*1.411,2.029,key,.108,.247,decal,doorPanel)
      b.side(s*1.414,1.612,key,.044,.114,lock)
    }
    if(trailer)b.side(s*1.412,2.905,m,.221,.221,decal,t===s?access:bike)
  }
  b.motion=move.fixed
}
function cabinet(b,s,z){
  // The map is on the inclined access cover above the door opening.
  // +u follows the reader's right on either side of the car.
  const p=(u,v,d=0)=>[s*(1.177-.151*v-d),2.803+.292*v,z+s*u]
  const plate=(a,c,l,h,d,m,uv)=>b.face([p(a,l,d),p(c,l,d),p(c,h,d),p(a,h,d)],m,uv)
  const front=[p(-.894,0),p(.894,0),p(.894,1),p(-.894,1)]
  const back=front.map(([x,y,u])=>[s*1.281,y,u])
  b.skin(front,back,lining)
  b.face(front,ivory)
  plate(-.886,.886,.016,.027,.002,brushed)
  plate(-.882,.882,.975,.996,.002,moulding)
  for(const t of sides){
    plate(t*.781-.002,t*.781+.002,.026,.977,.002,brushed)
    b.rod(p(t*.827,.772,.001),p(t*.827,.772,.009),.018,moulding,12)
    b.rod(p(t*.827,.772,.009),p(t*.827,.772,.012),.01,stainless,9)
    b.rod(p(t*.827,.772,.012),p(t*.827,.772,.013),.006,jamb,7)
  }
  plate(-.762,.762,.045,.965,.0035,decal,networkMap.paper)
  b.box(s*1.233,2.809,z,.118,.024,1.776,lining)
  b.box(s*1.184,2.802,z,.015,.008,1.77,brushed)
}
function doorway(b,s,z,trailer){
  if(b.close)cabinet(b,s,z)
  b.side(s*1.365,3.115,z,well*2,.062,seal)
  if(b.near){
    for(const sign of sides){
      const t=z+sign*(well-.022)
      b.box(s*1.302,1.903,t,.164,2.373,.044,seal)
      b.box(s*1.211,1.939,t,.111,2.304,.086,lining)
      if(b.close){
        b.box(s*1.161,.971,t,.084,.325,.148,brushed)
        b.side(s*1.224,1.981,t-sign*.036,.11,.204,decal,reverseUV(instructions))
        b.side(s*1.268,.986,t,.097,.037,ivory)
      }
    }
    b.box(s*1.246,3.118,z,.274,.109,1.538,moulding)
    b.box(s*1.217,.756,z,.253,.083,1.537,brushed)
    if(b.close){
      b.deck(s*1.26,.804,z,.156,1.442,rubber)
      b.deck(s*1.311,.806,z,.032,1.446,pole)
      b.side(s*1.34,.729,z,.621,.112,decal,routePanel)
    }
    b.motion=move.step
    b.box(s*1.194,.696,z,.292,.079,1.461,dark)
    b.box(s*1.194,.735,z,.273,.035,1.455,lightAlloy)
    b.motion=move.fixed
  }
  for(const t of sides)leaf(b,s,z,t,trailer)
}
export function amSides(b,trailer){
  const end=trailer?trailerEnd:amEnd
  const limit=trailer?trailerEnd:cabJoint
  const doors=trailer?trailerDoors:cabDoors
  const [a,z]=doors
  const rows=trailer?trailerPanels:cabPanels
  for(const s of sides){
    flank(b,s,-end,a-well,rows[0],a-1.947,trailer)
    flank(b,s,a+well,z-well,rows[1],0,trailer)
    flank(b,s,z+well,trailer?end:8.589,rows[2],z+1.941,trailer)
    panel(b,s,skin,-end,limit,3.144,3.188,ink)
    panel(b,s,skin,-end,limit,3.188,3.221,pinstripe)
    if(!trailer)driverDoor(b,s)
    sideLabels(b,s,trailer)
    for(const u of doors)doorway(b,s,u,trailer)
  }
}
