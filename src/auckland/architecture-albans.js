import {roof,edges} from './roofs.js'
import {shade} from '../mesh.js'
import {retailWalk} from './architecture-walk.js'
import {elevation} from './architecture-elevation.js'
import {recess} from './architecture-recess.js'
import {
  ivory,white,concrete,ash,black,slate,cream,blue,red,coal,
  bottom,field,line,cap,pane,joinery,panel,courtyard,retail,flat,strut,hangingSign,section
} from './architecture-shop-parts.js'

// The corner at 452–466, Dominion Rd / St Albans Avenue. References
// 363639439, 363639443, 359426863, 359426869 and 428487862 on KartaView.
// Existing occupants checked against https://www.dominionrd.co.nz/dom-data
// (there are no surveyed shop names in this particular building).
const clay=0xb36646,render=0xb1aa97,leaf=0x84917d,creamStone=0xe6d7ae
const fillet=0xcdcdc2
const brick=0xb16549
function hinge(b,x,y,w,h,open){
  const half=w*.5
  joinery(b,x,y,.041,w,h,ivory,2,.157)
  if(!open||b.level)return
  for(const side of [-1,1]){
    const t=x+half*side*.5
    b.at(t,y+h*.5,.117,0,()=>{
      pane(b,0,-h*.171,.014,half-.081,h*.332,0x97aeb1)
      b.box(0,-h*.334,0,half,.049,.062,ivory)
      for(const s of [-1,1])b.box(s*half*.484,-h*.17,0,.044,h*.344,.07,ivory)
    },-.51)
  }
}
function coveredLink(b,m,e,head,top){
  const w=e.w,a=w*.5
  field(b,-a,a,bottom(b,e),top,0,0xb6b2a2,'plaster')
  const y=head+.381
  section(b,e,0,w*.495,part=>{
    retail(b,m,part,head,.681,2.697,red,0x3779a0,[
      [1,null,[0x296084,white],{name:'Scrubby Dubby',detail:'laundry'},5]
    ])
    b.box(-1.697,head-1.354,.205,1.993,2.703,.149,0xb12d25,'paint',.73)
    b.at(-1.707,head-1.276,.263,0,()=>hangingSign(b,0,0,1.559,.753,0x245672,white,'OPEN'))
    b.box(0,y-.644,1.426,3.343,.275,.113,black)
    b.label('LAUNDROMAT',0,y-.646,1.492,2.841,.221,white,black,'shop')
    for(const s of [-1,1])b.box(s*1.289,y-.397,1.426,.027,.247,.026,black)
  })
  section(b,e,w*.495,w,part=>{
    retail(b,m,part,head,.733,2.632,black,0x373838,[
      [1,null,[0x373838,white],{name:'Fryday',k:1,detail:'restaurant'}]
    ])
    for(let j=0;j<4;j++){
      const t=part.w*((j+.5)/4-.5)
      b.box(t,y+.425,2.812,.025,.029,.538,black)
      b.box(t,y+.327,3.068,.087,.209,.079,black)
    }
  })
  b.box(0,top-.033,.057,w+.11,.133,.246,concrete)
  for(let j=0;j<5;j++){
    const x=w*((j+.5)/5-.5)
    hinge(b,x,top-1.244,1.94,1.721,j!==2)
    if(j%2===0)b.box(x-w*.1,top-1.179,.094,.214,2.308,.203,0x504c55)
  }
}
function lintel(b,x,y,reach,col){
  let prevX=x-reach,prevY=y
  for(let j=1;j<=11;j++){
    const f=j/11,u=x+reach*(f*2-1),v=y+.247*(1-(f*2-1)**2)
    b.beam(prevX,prevY,u,v,.058,.248,.139,col)
    prevX=u;prevY=v
  }
}
function upperWall(b,w,low,high,green=false){
  const half=w*.5,col=green?leaf:render
  field(b,-half,half,low,high,.021,col,'plaster',.837)
  if(b.level===2)return
  const bounds={left:-half,right:half,head:high,base:low,z:.035}
  recess(b,bounds,0,high-.027,w,.095,.396,.488)
  if(b.level)return
  // Narrow brick bed joints remain visible under the lime paint.
  const tone=shade(col,.868)
  for(let dy=.088;dy<high-low;dy+=.087)line(b,0,low+dy,.026,w,.009,tone)
}
function pilaster(b,x,y,height,support){
  b.box(x,y+height*.5,.111,.428,height,.308,brick,'archBrick',.851)
  b.box(x,y+height+.036,.116,.502,.088,.384,clay)
  if(support){
    b.box(x,y+height-.351,.318,.347,.691,.39,creamStone,'plaster')
    for(let i=0;i<4;i++)b.box(x,y+height-.741-i*.055,.253,.359,.058,.501-.104*i,creamStone)
    b.box(x,y+height+.023,.299,.44,.088,.484,clay)
  }
}
function wall452(b,m,e,base){
  const w=e.w,head=base+2.927,top=base+6.947
  const left=-w*.5,floor=base+3.133
  const pitch=1.403,front=4.689,apex=left+front*.5
  upperWall(b,w,floor,top)
  field(b,left,-left,bottom(b,e),floor,.006,0x201f20)
  retail(b,m,e,head-.163,.417,.751,black,0x292b2c,[
    [2,null,[black,0xf1e6ad],{name:'CINTA    Malaysian Restaurant',k:1,detail:'restaurant'}],
    [1,null,[slate,white],null,3],[1,null,[0x363536,white],null,0]
  ])
  b.box(0,head+.273,.132,w,.099,.316,ash)
  for(let j=0;j<4;j++){
    const x=left+front+(w-front)*j/3
    if(j<3){
      const t=x+(w-front)/6
      joinery(b,t,top-1.307,.044,1.739,1.866,ivory,2,.151)
      b.box(t,top-2.302,.124,1.966,.115,.178,brick,'archBrick')
      b.box(t,top-3.04,.044,1.379,.353,.089,creamStone)
      line(b,t,top-3.037,.102,1.297,.251,0x353830)
      b.box(t,top-3.037,.113,.063,.251,.039,creamStone)
      if(j===1)b.pipe([t+.322,top-2.626,.235],[t+.322,top-.087,.235],.043,cream,'paint',.043,7)
    }
    pilaster(b,x,head+.344,top-head-.116,true)
  }
  pilaster(b,left+.127,head+.281,top-head-.046,false)
  b.face('plaster',render,[left,top-.022,.033],[left+front,top-.022,.033],[apex,top+pitch,.033])
  b.face('plaster',render,[left+front,top-.493,-.154],[left,top-.493,-.154],[apex,top+pitch,-.154])
  for(const s of [-1,1]){
    b.beam(apex,top+pitch,apex+s*front*.5,top,.14,.165,.246,clay)
  }
  line(b,apex,top+.367,.072,.139,.736,0x575044)
  joinery(b,apex,top-1.386,.036,2.102,1.955,ivory,3,.211)
  lintel(b,apex,top-.508,1.153,clay)
  for(const s of [-1,1])b.box(apex+s*1.613,top-.559,.048,1.089,.247,.122,clay)
  const eave=(w-front)*.5
  b.box(front*.5,top-.108,.139,eave*2,.173,.348,ivory)
  b.pipe([left+front,top-.064,.334],[-left,top-.064,.334],.067,fillet,'paint',.067,7)
  if(!b.level)for(let k=0;k<31;k++)b.box(left+front+.464*k,top-.203,.173,.067,.156,.327,cream)
  // Sloping clay-tile roof behind the gable, carried over the full return
  // to St Albans Avenue. The separate streetwall hides the low roof valley.
  const depth=11.989
  const plane=(x,h,u,k)=>b.face('panTiles',0xbd704c,[x,h,-.16],[u,k,-.16],
    [u,k,-depth],[x,h,-depth],[0,0,0,Math.hypot(u-x,k-h),depth,Math.hypot(u-x,k-h),depth,0])
  plane(left,top-.273,apex,top+pitch-.171)
  plane(apex,top+pitch-.171,left+front+1.326,top-.351)
  b.pipe([apex,top+pitch-.167,-.127],[apex,top+pitch-.167,-depth],.104,clay,'paint',.104,7)
  for(let j=0;j<2;j++){
    const x=left+front+1.321+j*6.34
    plane(x,top-.44,x+3.17,top+.129)
    plane(x+3.17,top+.129,x+6.34,top-.44)
  }
}
function side452(b,e,base){
  const y=base+3.678,top=base+6.721,a=e.w*.5
  field(b,-a,a,bottom(b,e),y,.011,black,'plaster')
  upperWall(b,e.w,y,top,true)
  for(let j=0;j<4;j++){
    const x=e.w*((j+.5)/4-.5)
    joinery(b,x,top-.953,.046,j===3?.836:1.365,1.423,ivory,j===3?1:2,.181)
    b.box(x,top-1.769,.116,j===3?.967:1.624,.163,.221,leaf)
  }
  for(const x of [-a+.228,.023,a-.218])pilaster(b,x,y-.168,top-y+.351,false)
  b.box(0,top-.058,.133,e.w+.058,.144,.351,fillet)
  b.pipe([-a,top-.048,.331],[a,top-.048,.331],.073,ivory,'paint',.073,7)
  b.pipe([-.574,y-.445,.103],[-.574,top-.103,.103],.069,leaf,'paint',.069,7)
  if(!b.level)for(let j=0;j<22;j++)b.box(-a+.237+j*.54,top-.188,.151,.089,.188,.348,ivory)
  const w=e.w*.432,x=a-w*.5-.28
  b.box(x,y+.796,.226,w*.804,1.536,.116,black)
  b.label('Cinta',x-1.081,y+1.13,.291,1.546,.604,white,black,'shop')
  b.label('Malaysian Restaurant',x+.842,y+1.086,.291,2.138,.456,white,black,'shop')
  b.box(x,y+.436,.266,w*.808,.591,.113,0x872e2d)
  b.label('Dine in & Takeaway',x,y+.444,.331,3.862,.364,white,0x872e2d,'shop')
  line(b,x,y-1.959,.063,w,1.851,0x676964)
  pane(b,x,y-1.966,.079,w-.134,1.77)
  for(let j=0;j<3;j++){
    const u=x+w*(j-1)/3
    if(!b.level)for(let k=0;k<18;k++)line(b,u,y-1.164-.064*k,.087,w/3-.102,.049,0x87694a)
    b.box(u-w/6,y-1.96,.139,.094,1.823,.184,coal)
  }
  b.box(x,y-1.026,.32,w+.23,.239,.653,black)
  b.box(-3.415,y-1.559,.059,1.613,2.627,.128,0x242525)
  b.box(-3.41,y-.456,.115,1.509,.344,.055,0x414648)
  courtyard(b,e)
}
function corner(b,m,lines,base){
  const walls=retailWalk(m,b.region).lines||lines
  const top=base+6.394
  flat(b,walls,top-.221)
  for(const [i,e] of walls.entries()){
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      const a=e.w*.5
      if(i===5){
        section(b,e,0,18.964,s=>wall452(b,m,s,base))
        section(b,e,18.964,e.w,s=>coveredLink(b,m,s,base+2.764,top))
      }else if(i===4)side452(b,e,base)
      else{
        panel(b,e,i===6?0xb3ada0:render,top)
        cap(b,e,top,0x7b827e)
        if(i===6){
          field(b,-a,a,bottom(b,e),base+3.271,.049,0xaa9685,'plaster')
          b.box(0,base+3.142,.072,e.w,.091,.111,concrete)
          hinge(b,-3.222,top-1.41,1.68,.947,true)
          b.at(-a+2.076,0,.082,0,()=>hangingSign(b,0,top-1.544,3.803,2.226,black,white,'Fryday'))
          b.box(-a+.292,top-3.171,.106,.156,6.139,.259,0x516172)
          for(let k=1;k<4;k++)line(b,-a+e.w*k*.25,base+3.452,.062,.033,5.979,0x888073)
          courtyard(b,e)
        }else if(e.w>3.7)elevation(b,-a+.236,base+.39,a-.236,top-.316,.048,8,369,0xe6d7cb,2)
      }
    })
  }
}

// The opposite low shopping block follows a substantially lower street
// parapet than the roof of its deep rear shed (363639435, 363639439).
function west(b,m,lines,base){
  const walls=retailWalk(m,b.region).lines||lines
  const north=m.id===4023993,roofY=base+(north?4.719:5.203)
  flat(b,walls,roofY,0x939896)
  for(const [i,e] of walls.entries()){
    const front=north?i===10:i===12||i===14
    const a=e.w*.5
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      panel(b,e,concrete,roofY,0)
      cap(b,e,roofY,ash)
      if(front){
        const y=59.423
        if(north){
          retail(b,m,e,y,.527,2.604,slate,null,[
            [4.281,/Cabello/i,[0x655965,white],null,5],[5.748,/Domino/i,[0x13545b,white]],
            [11.763,/Driving Sound/i,[black,0xf1422a],null,0],[4.638,null,[0xbeb3a3,black],null,0]
          ])
          for(const x of [-8.734,-3.139,8.651])b.box(x,y+.992,.109,.137,1.909,.209,ivory)
          b.box(1.125,y+1.246,.068,11.717,1.116,.131,0x242727)
          b.label('DRIVING   SOUND',1.125,y+1.247,.137,8.353,.673,0xe1e0dc,0x242727,'shop')
        }else if(i===14){
          retail(b,m,e,y,.283,3.621,0x6e716f,concrete,[
            [4.21,null,[slate,white],null,5],[8.634,/Flash/i,[0x7b3943,white]],
            [6.158,null,[slate,white],null,0],[11,/Disabled/i,[0x46556a,white],null,0]
          ])
          const x=-a+8.46
          b.box(x,y+1.143,.089,8.785,1.955,.143,0x915766)
          b.label('Flash Dental',x,y+1.172,.173,5.385,.721,ivory,0x915766,'shop')
          b.box(x+4.227,y+1.349,.913,.149,1.545,1.809,black)
          for(const s of [-1,1])b.at(x+4.227+s*.083,y+1.349,.913,s*Math.PI*.5,()=>{
            b.label('DENTIST',0,0,0,1.647,.446,white,black,'shop')
          })
          b.box(9.619,y+1.013,.077,10.866,1.66,.139,0x404959)
        }else{
          retail(b,m,e,y,.33,2.394,0x696966,ivory,[
            [5.47,null,[slate,white],null,0],[5.97,null,[slate,white],null,0],[5.55,null,[slate,white],null,5]
          ])
          b.box(0,y+1.01,.028,e.w,1.941,.179,0x273e68)
        }
        if(!b.level)for(let j=0;j<Math.floor(e.w/4.32);j++){
          const x=e.w*((j+.397)/Math.floor(e.w/4.32)-.5)
          strut(b,x,roofY-.237,y+.149,i===14?3.313:2.227,0x7d8687)
        }
      }else if(e.w>6.357){
        elevation(b,-a+.119,bottom(b,e)+.628,a-.119,roofY-.298,.018,7,389,0xc7c5b8,1)
      }
    })
  }
  const width=north?14.67:41.839,depth=north?15.521:17.729
  const e=north?walls[10]:walls[14]
  const x=north?1.742:-6.407
  const z=north?-2.099:-3.246
  const section=[[x-width*.5,z],[x+width*.5,z],[x+width*.5,z-depth],[x-width*.5,z-depth]]
  const deck=section.map(([u,v])=>[e.cx+u*e.nz+v*e.nx,e.cz-u*e.nx+v*e.nz])
  roof(b,deck,[],edges(deck),roofY,roofY+(north?2.671:3.258),1,0xa2a6a4,b.level<2)
}
export function albans(b,m,lines,base){
  if(m.id===4023816)corner(b,m,lines,base)
  else if(m.id===4023991||m.id===4023993)west(b,m,lines,base)
  else return false
  return true
}
