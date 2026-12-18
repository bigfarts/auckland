import {cores} from './airport-plan.js'
import {white,steel,zinc,silver,navy} from './airport-frame.js'

// Public Transport Hub photographs by TSA Riley and DHC show the
// dark, floor-to-ceiling terminal signs, silver-lined lift bays and
// luminous white arrows. Locations follow the lift core footprints.
const inside='airportInside',lamp='archLantern'
const charcoal=0x242729,black=0x111317,blue=0x123a83
const chalk=0xf7f6ec,concrete=0xc8c6bc

function lining(b,w,h,col){
  b.box(0,h*.5-.134,.013,w,h+.268,.033,col,inside)
  b.box(0,.08,.046,w,.21,.039,0x5e6668,inside)
  b.box(0,h-.041,.052,w,.082,.052,black,inside)
  // Narrow negative joints with a metal reveal over the plinth.
  const n=Math.ceil(w/1.466)
  for(let i=1;i<n;i++){
    const x=w*(i/n-.5)
    b.box(x,h*.5,.032,.014,h,.008,black,inside)
    if(!b.level)b.box(x+.012,h*.5,.032,.008,h,.008,steel,inside)
  }
  b.box(0,.201,.05,w,.026,.044,silver,inside)
}

// A wide flight pictogram and the multiple white direction lines
// remain recognisable from a car lane without relying on font support.
function terminal(b,w,h,direction){
  lining(b,w,h,charcoal)
  const centre=Math.min(h*.546,2.51)
  const line=(a,y,c,v,size)=>b.beam(a,centre+y,c,centre+v,.079,size,.013,chalk,lamp)
  const u=direction*w*.055,scale=Math.min(1,w/7.162)
  for(const side of [-1,1]){
    const p=u+side*scale*.659
    line(u,.243,p,-.154,.097*scale)
    line(u,-.401,u+side*scale*.281,-.577,.076*scale)
    const tip=direction*w*.412
    line(tip-direction*.622*scale,side*.647*scale,tip,0,.069)
    for(let k=0;k<3;k++){
      const x=tip-(.381+.207*k)*scale*direction
      line(x-direction*.273*scale,.411*scale*side,x,0,.025)
    }
  }
  b.box(u,centre+.047,.084,.142*scale,1.202,.031,chalk,lamp)
  b.pipe([u,centre+.593,.084],[u,centre+.741,.084],.071*scale,chalk,lamp,.016,9)
  line(direction*w*.194,0,direction*w*.399,0,.061)
  const t=-direction*w*.261
  b.box(t,centre,.055,.408*w,.886*scale,.037,black,inside)
  b.label('International',t,centre+.188*scale,.087,w*.39,.357*scale,white,black,'backlit')
  b.label('Terminal',t,centre-.188*scale,.087,w*.39,.357*scale,white,black,'backlit')
}

function lobby(b,w,h,index){
  lining(b,w,h,concrete)
  const n=w>7?2:1
  const head=Math.min(h-.841,2.554)
  const width=2.105
  for(let i=0;i<n;i++){
    const t=(i-(n-1)*.5)*2.894
    b.box(t,head*.5,.069,width,head,.097,0x475258,inside)
    for(const s of [-1,1]){
      b.box(t+s*.96,head*.5,.137,.149,head,.064,silver,inside)
      b.box(t+s*.429,head*.5-.041,.122,.84,head-.109,.029,0x818888,inside)
      b.box(t+s*.876,head*.5,.174,.024,head,.026,steel,inside)
      b.box(t+s*.429,.015,.128,.856,.063,.05,steel,inside)
      if(!b.level)for(let k=0;k<3;k++)
        b.box(t+s*(.201+k*.017),head*.5-.057,.142,.011,head-.162,.007,zinc,inside)
    }
    b.box(t,head-.022,.136,width,.143,.074,silver,inside)
    b.box(t,head+.206,.106,.521,.201,.089,black,inside)
    b.label('G',t,head+.208,.164,.292,.147,white,black,'backlit')
    const x=t+1.251
    b.box(x,1.095,.067,.157,.432,.051,silver,inside)
    b.box(x,1.095,.092,.095,.314,.028,charcoal,inside)
    b.pipe([x,1.099,.107],[x,1.099,.126],.031,chalk,lamp,.031,10)
  }
  const top=head+.641
  const name=index===1?'P60 parking':index===4?'Car rentals':'P180 parking'
  b.box(0,top,.096,3.672,.481,.099,charcoal,lamp)
  b.label('Lifts    •    '+name,0,top,.157,3.436,.299,white,charcoal,'backlit')
  b.box(0,top+.25,.169,3.606,.048,.138,zinc,inside)
  b.box(0,top+.217,.169,3.497,.019,.106,white,lamp)
  const x=w*.5-.636
  b.box(x,1.762,.067,.673,1.052,.046,blue,lamp)
  b.label('P',x,1.953,.107,.412,.469,white,blue,'backlit')
  b.label('Parking',x,1.553,.104,.608,.163,white,navy,'backlit')
}

function service(b,w,h){
  lining(b,w,h,0x8c8a84)
  const x=w*.21
  b.box(x,1.283,.066,2.131,2.558,.071,steel,inside)
  for(const s of [-1,1]){
    const u=x+s*.497
    b.box(u,1.253,.103,.978,2.481,.037,zinc,inside)
    b.box(u,.191,.131,.963,.344,.028,silver,inside)
    if(b.level)continue
    for(let i=0;i<8;i++){
      b.box(u,.524+.047*i,.127,.697,.043,.027,0x353b3e,inside)
      b.box(u,.542+.047*i,.149,.737,.025,.025,silver,inside)
    }
    b.box(x+s*.111,1.083,.141,.046,.263,.079,steel,inside)
    b.box(x+s*.173,1.091,.184,.154,.033,.051,silver,inside)
  }
  b.box(x+.503,1.651,.136,.298,.231,.019,0x2d4c61,inside)
  b.label('Staff',x+.503,1.653,.151,.264,.083,white,navy,'backlit')
}

export function hubFaces(owns,frame){
  for(const [i,[u,v,w,d]]of cores.entries()){
    function wall(x,z,width,a,part){
      if(!owns(x,z))return
      const f=frame(),y=f.floor(x,z,.135)
      const h=(i===4?11.392:10.362)-y
      f.place(x,y,z,a,()=>part(f.b,width,h,i))
    }
    wall(u,v-d*.5,w,Math.PI,i===0||i===2?(b,w,h)=>terminal(b,w,h,1):lobby)
    if(i===4)continue
    wall(u-w*.5,v,d,Math.PI*.5,i===0||i===3?(b,w,h)=>terminal(b,w,h,1):service)
    wall(u+w*.5,v,d,-Math.PI*.5,i===1||i===2?(b,w,h)=>terminal(b,w,h,-1):service)
  }
}
