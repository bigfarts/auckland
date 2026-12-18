import {facade} from './university-library-kit.js'
import {raised,bridgeV,bridgePlan} from './university-library-plan.js'
import {white,pale,silver,aluminium,slate,iron,seal,navy,shadow,wall,
  plinth,flashing,plan,prism,rib,verticals,support,shop,railing,condenser} from './university-library-shell.js'

const concrete=0xb7b4a9,smoke=0x384248,teal=0x197c61
const shades=[45.58,48.741,52.141,55.505]

// The two front wings flank a recessed landing on Alfred Street.
// Across the lawn, the stepped edge projects past the masonry piers.
export function clerestories(k,F,levels,posts,band=concrete){
  const w=F.span
  for(let i=0;i+1<levels.length;i++){
    const y=levels[i],h=levels[i+1],sill=y+.624
    F.box(0,w,y-.081,sill,-.028,.364,band,'plaster')
    F.glass(.009,w-.009,sill-.036,h-.073,-.178,2,5+i,smoke)
    if(k.far)continue
    rib(k,F,.008,w-.009,h-.698,h-.641,-.129,seal)
    rib(k,F,-.042,w+.043,sill-.054,sill+.076,.054,aluminium,.171)
    verticals(k,F,.043,w-.043,sill,h-.071,-.094,iron,posts*3,.064,.127)
  }
  F.box(-.083,w+.091,levels.at(-1)-.134,levels.at(-1)+.059,.117,.56,white,'metal')
  if(k.far)return
  F.posts(.108,w-.108,levels[0]-.075,levels.at(-1)-.057,.039,posts,.216,.371,band)
}
function frontWing(k,l,r,bar){
  const a=-22.062,d=.026
  k.block(l+.227,r-.224,a+.247,d-.265,41.324,55.34,iron,0x999a95)
  k.block(l-.061,r+.061,a-.074,d+.093,55.344,55.552,flashing,0x949798)
  const north=facade(k,r,a,l,a),south=facade(k,l,d,r,d)
  const left=facade(k,l,a,l,d),right=facade(k,r,d,r,a)
  const [outside,cheek]=bar?[left,right]:[right,left]
  clerestories(k,north,shades,2,iron)
  clerestories(k,south,shades.slice(1),2)
  clerestories(k,outside,shades,5)
  outside.box(0,outside.span,41.294,45.598,.012,.349,plinth,'plaster')
  cheek.box(0,cheek.span,41.283,55.386,-.018,.382,0x60666a,'metal')
  north.box(0,north.span,41.644,42.674,.037,.331,plinth,'plaster')
  south.box(0,south.span,41.427,48.769,-.171,.343,smoke,'metal')
  south.glass(.186,south.span-.186,45.713,48.483,-.108,2,7)
  verticals(k,south,.178,south.span-.178,45.586,48.63,.033,shadow,6)
  shop(k,north,bar?'SHADOWS':'Student Union Building',bar?0x202326:navy,
    bar?3:0,42.662,45.612,{style:bar?'backlit':'shop'})
  if(k.far)return
  for(let i=0;i<4;i++){
    const y=42.72+i*3.229
    cheek.box(bar?18.436:0,bar?22.06:3.573,y,y+.16,.04,.263,aluminium,'metal')
  }
  if(bar){
    const w=outside.span
    for(let z=0;z<w;z+=4.42)outside.box(z,z+.269,41.753,45.595,.087,.251,concrete,'plaster')
    outside.box(3.337,16.783,48.265,48.923,.412,.657,navy,'metal')
    outside.label('Student Union Building',10.071,48.588,.433,10.311,.499,pale,navy)
  }else{
    for(let z=0;z<outside.span;z+=4.42)outside.box(z,z+.271,41.73,45.535,.071,.338,plinth,'plaster')
  }
  if(k.detail){
    north.box(-.161,north.span+.157,45.45,45.651,1.109,1.33,seal,'metal')
    north.box(-.16,north.span+.141,45.631,45.739,1.134,1.349,flashing,'metal')
    // Pair of canopy returns above the flanks of the access stair.
    const side=bar?0:north.span,a=bar?-1.976:0
    north.box(side+a,side+a+1.975,46.703,46.806,.792,.261,slate,'metal')
    north.box(side-.056,side+.056,46.321,47.135,.794,.916,iron,'metal')
    north.light(side+a+.985,46.663,.691,1.871,43.885)
    for(const i of [.265,north.span*.5,north.span-.265]){
      north.rail(i,i,45.832,46.939,.112,.052,slate)
      k.line(north.point(i,46.924,.107),north.point(i,45.703,1.007),.044,silver)
    }
    for(let n=0;n<8;n++){
      const x=l+(r-l)*n/8
      k.block(x,x+.055,a+.25,d-.174,55.539,55.602,0xc5c6c3)
    }
  }
}

function marquee(k){
  const l=6.15,r=20.186,z=-18.483,d=.172,x=13.542
  k.block(l,r,z+.207,d,48.733,58.384,0xc1c1bb)
  const f=facade(k,r,z,l,z)
  clerestories(k,f,[48.814,52.038,55.371,58.363],4,slate)
  const edges=[[l,58.398],[x,59.776],[r,58.475]]
  for(let i=0;i<2;i++){
    const [u,y]=edges[i],[v,h]=edges[i+1]
    k.face(0xd3d3c8,[u,y,d],[v,h,d],[v,h,z],[u,y,z],27)
    if(!k.far){
      k.line([u,y+.021,z],[v,h+.021,z],.127,white)
      k.line([u,y,d],[v,h,d],.127,white)
      k.line([u,y+.031,z],[u,y+.031,d],.091,aluminium)
    }
  }
  for(const a of [d,z]){
    k.face(0xc3c6bd,[l,58.311,a],[r,58.311,a],[x,59.749,a])
  }
  // A separate narrow screen faces the top landing. The two green
  // flags and the wide entablature are visible from across Alfred.
  const G=facade(k,17.923,-18.462,7.784,-18.462)
  G.box(-.222,G.span+.227,48.409,49.547,1.018,1.389,0x324143,'metal')
  G.box(-.268,G.span+.289,49.546,49.651,1.113,1.469,white,'metal')
  G.label('EAT  •  DRINK  •  CHILL',G.span*.5,48.989,1.037,8.717,.792,pale,0x324143)
  if(k.far)return
  for(const [x,name] of [[1.342,'FOOD COURT'],[8.699,'THE QUAD']]){
    G.box(x-1.018,x+1.017,45.7,48.459,.217,.18,teal,'metal')
    G.label(name,x,47.953,.233,1.972,.342,pale,teal,'shop')
    for(let j=0;j<4;j++){
      const a=46.129+j*.382
      G.rail(x-.897,x-.084,a,a+.268,.239,.044,0x90ba96)
      G.rail(x+.897,x+.084,a,a+.268,.239,.044,0x90ba96)
    }
    G.box(x-1.072,x+1.067,45.515,45.741,.332,.711,iron)
  }
  for(let side of [7.865,17.729])support(k,side,-18.741,42.802,48.545,.116,slate)
  if(!k.detail)return
  for(const x of [2.828,5.081,7.348])G.light(x,48.377,.339,1.081,raised)
  G.box(0,G.span,42.278,45.565,.411,.757,plinth,'plaster')
  const stairs=facade(k,17.98,-18.917,7.744,-18.917)
  for(const [a,b] of [[0,3.043],[6.581,10.134]]){
    const p=stairs.point(a,0,0),q=stairs.point(b,0,0)
    railing(k,facade(k,p[0],p[2],q[0],q[2]),raised,.017,false)
  }
}
function alleyFloor(k,l,r,a,d){
  const floor=k.interior()
  floor.block(l,r,a,d,45.286,raised,0x797875,0x9b9589)
  if(!k.detail)return
  const m='libraryAisle'
  // Broad neutral tiles and a pair of contrasting bands remain within
  // the covered galleries. The open-air court uses the campus paving.
  for(let x=l+.792;x<r-.032;x+=.792){
    const h=raised+.004
    k.skin(m,0x78746d,[x,h,d],[x+.009,h,d],[x+.009,h,a],[x,h,a])
  }
  for(let z=a+.792;z<d-.032;z+=.792){
    const h=raised+.003
    k.skin(m,0x77736d,[l,h,z+.009],[r,h,z+.009],[r,h,z],[l,h,z])
  }
}
function vestibule(k){
  const y=raised
  alleyFloor(k,7.744,17.978,-18.961,.096)
  const room=k.far?k:k.interior()
  room.block(7.836,11.746,-18.331,-.154,41.646,48.852,iron)
  room.block(16.456,17.96,-18.327,-.146,41.587,48.782,iron)
  room.block(7.815,17.966,-18.407,.059,48.727,49.09,0xc6c5bd)
  const west=facade(room,11.851,.01,11.851,-18.398)
  const east=facade(room,16.315,-18.409,16.315,.025)
  const court=facade(room,7.744,.029,17.965,.029)
  west.face(0,west.span,y,48.731,-.091,seal)
  east.face(0,east.span,y,48.731,-.092,seal)
  shop(room,west,'The Bowl',0x335b56,2,y,48.683,{right:4.493})
  shop(room,west,'Chi Chop',0xd38d32,3,y,48.689,{left:4.515,right:10.152,tint:seal})
  shop(room,west,'Conscious Eats',0x456240,3,y,48.677,{left:10.183})
  shop(room,east,'Hollywood Bakery',0x8c352a,14,y,48.696,{left:4.523,right:11.527})
  shop(room,east,'Brave the Crave',0x2c3038,3,y,48.689,{left:11.541})
  east.box(0,4.51,y,48.694,.002,.141,0x95918b)
  court.box(0,4.133,y-.424,48.764,0,.339,plinth)
  court.box(8.541,10.409,y-.434,48.743,0,.351,plinth)
  court.glass(.242,3.95,45.71,48.011,.018,2,2)
  court.label('The Bowl',2.05,48.354,.067,3.136,.421,pale,0x335b56)
  if(!k.detail)return
  for(let j=0;j<2;j++){
    const z=1.122+j*1.814,x=z-.699,w=z+.704
    east.box(x,w,y,y+2.132,.064,.099,iron)
    east.box(x,w,y+2.104,y+2.561,.107,.129,0xe3ab31)
    east.label('ASB',z,y+2.334,.131,1.11,.363,shadow,0xe3ab31)
    east.box(x+.214,w-.219,y+.989,y+1.917,.109,.113,seal,'metal')
    east.box(x+.292,w-.299,y+1.237,y+1.827,.131,.067,0x25465e)
    east.box(x+.343,w-.323,y+.817,y+.932,.244,.23,aluminium,'metal')
    east.box(x+.42,w-.41,y+.677,y+.749,.093,.071,shadow)
  }
  for(let v=-1.091;v> -18.22;v-=2.793){
    for(let x of [12.422,15.831])room.block(x-.114,x+.114,v-.072,v+.072,48.659,48.734,slate)
    west.light(-v,48.644,2.162,1.078,y)
  }
  const street=facade(room,16.31,-2.889,11.867,-2.889)
  street.box(.336,4.124,48.023,48.519,.115,.163,navy)
  street.label('Student Quad   ↑',2.224,48.259,.133,3.282,.337,pale,navy,'backlit')
  const back=facade(room,11.831,-2.785,16.312,-2.785)
  back.label('Alfred Street    ↑',2.238,48.271,.033,3.211,.347,pale,navy,'backlit')
}

const bridge=plan(bridgePlan)
function gallery(k){
  const room=k.far?k:k.interior()
  alleyFloor(k,18.433,26.249,.031,3.972)
  room.block(18.487,26.247,.031,3.972,41.663,45.491,plinth)
  room.block(18.468,26.247,.031,3.972,48.748,54.478,wall)
  const top=facade(k,18.498,3.917,26.254,3.917)
  clerestories(k,top,[48.725,51.588,54.449],2)
  const a=facade(room,18.521,.036,26.182,.036)
  a.glass(0,a.span,45.701,48.515,.026,2,5)
  verticals(room,a,.016,a.span-.014,45.69,48.644,.082,shadow,5)
  const c=facade(room,26.261,3.949,18.577,3.949)
  c.box(0,c.span,44.814,48.823,.026,.43,concrete)
  c.box(1.084,6.596,45.713,48.395,.049,.09,slate)
  c.glass(1.234,6.417,45.814,48.248,.073,2,6)
  verticals(room,c,1.221,6.431,45.742,48.313,.132,iron,4)
  prism(k,bridge,45.344,45.6,flashing,0xa5a299,concrete)
  prism(k,bridge,48.741,49.042,white,concrete,wall)
  prism(k,bridge,51.768,52.028,flashing,aluminium,slate)
  const end=facade(k,38.958,-.011,38.958,3.627)
  end.face(0,end.span,45.442,48.827,.015,seal)
  end.glass(.16,end.span-.16,45.639,48.42,.042,2,8)
  verticals(k,end,.151,end.span-.151,45.609,48.537,.122,aluminium,3)
  end.label('315   Kate Edger Information Commons',1.831,48.174,.144,3.262,.348,pale,navy,'backlit')
  for(const j of [1,-1]){
    const l=j>0?26.195:39.089,r=j>0?39.089:26.195
    const x=facade(k,l,bridgeV(l)+j*1.831,r,bridgeV(r)+j*1.831)
    const w=x.span
    x.glass(0,w,48.943,51.926,-.088,2,8)
    x.face(0,w,45.737,48.745,-.038,0x99b4b6,'balustrade')
    x.box(-.033,w+.039,45.392,45.894,.064,.274,0x909da0,'metal')
    x.box(-.039,w+.033,48.47,49.083,.054,.25,wall,'metal')
    if(k.far)continue
    x.posts(.067,w-.067,45.337,51.876,.058,6,.115,.156,iron)
    for(const h of [46.642,48.213,51.042])rib(k,x,.017,w-.028,h,h+.063,.056,iron)
    if(k.detail){
      for(let i=0;i<6;i++){
        const f=x.point(w*i/6,45.641,.079),t=x.point(w*(i+1)/6,48.646,.079)
        k.line(f,t,.031,aluminium)
      }
      if(j===1)for(let x=27.399;x<39;x+=2.78){
        const F=facade(room,x-1,bridgeV(x),x+1,bridgeV(x))
        F.light(1,48.708,0,1.392,45.60)
      }
    }
  }
  if(!k.detail)return
  for(const x of [19.361,22.694,25.4])a.light(x-18.57,48.672,1.989,1.271,45.60)
  c.label('Student Quad   →',3.941,48.539,.147,3.849,.399,pale,navy,'backlit')
}

export function studentUnion(k){
  frontWing(k,.024,7.803,true)
  frontWing(k,17.914,26.278,false)
  marquee(k)
  vestibule(k)
  gallery(k)
  for(const [x,z] of [[18.601,.191],[18.601,3.803],[26.217,.206],[26.231,3.841]])
    support(k,x,z,42.611,54.478,.122,concrete)
  if(k.far)return
  condenser(k,.721,4.697,-3.115,-1.223,55.496,56.073)
  condenser(k,21.134,24.907,-5.432,-3.454,55.543,57.263,wall)
}
