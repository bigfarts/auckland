import {facade,mid} from './university-library-kit.js'
import {court,edgerEast,edgerWest,spine,symondsPillars} from './university-library-plan.js'
import {white,pale,silver,aluminium,slate,iron,seal,navy,shadow,wall,plinth,flashing,
  plan,cap,prism,rib,verticals,shop,support,condenser} from './university-library-shell.js'

const east=plan(edgerEast),west=plan(edgerWest),atrium=plan(spine)
const levels=[38.067,41.919,45.597,49.406,53.253,57.362]
const sea=0x609899,tint=0x28565e,oxide=0x546668,pearl=0xc9ccc9

function curtain(k,F,n,first=0,end=5,d=0){
  const w=F.span
  for(let i=first;i<end;i++){
    const y=levels[i],h=levels[i+1]
    F.glass(.001,w-.001,y+.021,h-.081,d-.015,2,i,tint)
    F.box(-.003,w+.004,h-.373,h+.048,d+.027,.079,oxide,'metal')
    if(!k.coarse)rib(k,F,0,w,h-.967,h-.914,d+.042,0x617778)
  }
  if(!k.far)verticals(k,F,.034,w-.035,levels[first]-.046,levels[end],d+.052,
    0x7a9693,n,.061,.079)
}

function sunscreen(k,F,l,r,d,count,bay=-1){
  const y=45.894,h=57.389
  if(k.far){
    F.face(l,r,y,h,d,0xc5c4bc,'metal')
    return
  }
  // Panels stop at alternating office windows. The end panel on
  // Alfred stays continuous, veiling the two-storey curtain behind it.
  const opening=bay<0?[]:[[-1,2,0],[0,-1,1],[1,2,-1],
    [-1,0,1],[1,-1,2],[2,0,-1],[0,1,-1],[2,-1,0]][bay]
  for(let i=0;i<count;i++){
    const x=l+(r-l)*i/count,a=l+(r-l)*(i+1)/count
    const slot=opening[i],tint=i%2?0xc9cac5:0xc8c9c4
    const strip=(A,B)=>{
      const p=x+.018,q=a-.018
      F.face(p,q,A,B,d,tint,'libraryMesh',[p,A,q,A,q,B,p,B])
      rib(k,F,x+.019,a-.019,A,A+.047,d+.018,aluminium)
      rib(k,F,x+.019,a-.019,B-.042,B,d+.018,white)
    }
    if(slot>=0){
      const p=46.039+slot*3.722,q=p+3.431
      if(p>y+.319)strip(y+.024,p)
      if(q<h-.139)strip(q,h-.031)
      if(k.detail)for(let j=0;j<5;j++){
        const b=p+.51+j*.604
        rib(k,F,x+.014,a-.015,b,b+.073,d-.051,oxide)
      }
    }else strip(y+.024,h-.032)
    if(k.detail)for(const b of [x+.033,a-.033])rib(k,F,b-.009,b+.011,y+.071,h-.092,d+.038,white)
  }
  F.box(l-.037,r+.051,y-.126,y+.018,d+.066,.238,silver,'metal')
  F.box(l-.032,r+.033,h-.053,h+.107,d+.087,.316,white,'metal')
  for(let i=0;i<=count;i++){
    const u=l+(r-l)*i/count
    F.box(u-.027,u+.027,y-.046,h+.071,d+.018,.074,silver,'metal')
    for(const H of [45.89,49.334,53.254,57.269]){
      if(k.coarse&&H>46&&H<57)continue
      F.box(u-.044,u+.044,H,H+.081,d+.067,d+.157,aluminium,'metal')
      if(k.detail){
        F.box(u-.067,u+.068,H-.043,H+.127,d+.076,.119,white,'metal')
        rib(k,F,u-.021,u+.021,H+.007,H+.063,d+.09,slate)
      }
    }
  }
  if(k.coarse)return
  for(const H of [45.928,49.348,53.295]){
    const p=F.point
    k.skin('libraryMesh',0x777e7d,p(l,H,d-.021),p(r,H,d-.021),p(r,H,.019),p(l,H,.019))
    F.box(l,r,H-.058,H+.02,d*.578,.065,slate,'metal')
  }
}

function brand(k,F){
  const w=F.span
  const x=w-4.141,y=42.557,d=.121
  F.label('create your future',x,y+.249,d,3.49,.439,pale,seal,'vinyl')
  F.label('kei ōu ringaringa te ao',x,y-.221,d,3.734,.372,pale,seal,'vinyl')
  for(let i=0;i<4;i++){
    const p=(t,r)=>F.point(x-2.684+Math.cos(t*1.570796)*r,y+Math.sin(t*1.570796)*r,d)
    k.face([0xf7bc39,0x9abb46,0x2373b2,0xca4951][i],p(i,.739),p(i+1,.739),p(i+1,.21),p(i,.21))
  }
}

function diagonals(k,F,l,r,d){
  for(const side of [l,r])F.box(side-.049,side+.049,45.532,57.388,d,.096,silver,'metal')
  if(k.coarse)return
  for(let j=0;j<3;j++){
    const y=levels[2+j],h=levels[3+j]
    F.rail(l,r,y,y,d,.099,silver)
    F.rail(l,r,y+.042,h-.081,d,.044,silver)
    F.rail(r,l,y+.042,h-.081,d+.015,.044,silver)
    for(const x of [l,r])F.box(x-.036,x+.036,y,y+.066,d,d+.048,silver,'metal')
  }
}
function eastWing(k){
  cap(k,east,57.413,0xabb0ae)
  cap(k,east,37.81,slate,true)
  for(const [x,z,u,v] of east.sides){
    const F=facade(k,x,z,u,v)
    if(x===86.292&&u===86.292||z===-30.867)continue
    if(F.span<1.046){
      F.box(0,F.span,37.41,57.475,.016,.381,white,'metal')
      continue
    }
    curtain(k,F,Math.ceil(F.span/1.516))
    F.box(-.03,F.span+.014,36.537,38.121,.015,.271,plinth)
    if(z===30.038)sunscreen(k,F,.088,F.span-.043,.561,4)
    else if(x===61.032||x===68.477){
      for(let y of levels.slice(2))F.box(0,F.span,y-.415,y+.072,.222,.316,white,'metal')
    }
  }
  const side=facade(k,86.292,28.062,86.292,-30.867)
  curtain(k,side,37)
  side.box(0,side.span,36.787,38.189,.058,.354,plinth)
  side.box(-.021,side.span+.063,45.407,45.654,.95,1.041,oxide,'metal')
  const bays=8,w=(side.span-1.839)/bays
  for(let i=0;i<=bays;i++){
    const a=.852+i*w
    const y=45.45,z=symondsPillars[i]
    support(k,86.73,z,37.613,y,.236,0xcaced0)
    support(k,86.73,z,45.018,y,.316,white)
    if(i>=bays)break
    sunscreen(k,side,a+.068,a+w-.073,.874,3,i)
    if(i%2===1)diagonals(k,side,a+.076,a+w*.331,.768)
  }
  diagonals(k,side,side.span-1.022,side.span-.055,.799)
  const face=facade(k,86.292,-30.867,75.814,-30.867)
  curtain(k,face,7,1)
  shop(k,face,'NEEDO',0x29302f,3,court,41.381,{style:'backlit',tint:0xf6e1b8})
  face.box(.019,face.span-.019,41.359,41.957,.044,.112,oxide,'metal')
  sunscreen(k,face,.047,face.span-.073,.943,5)
  const inside=facade(k,75.814,-30.867,75.814,-27.392)
  curtain(k,inside,3)
  const west=facade(k,72.153,-30.814,68.477,-23.661)
  curtain(k,west,5)
  for(let x of [75.881,85.984]){
    support(k,x,-31.12,37.793,45.781,.239,white)
    support(k,x,-31.12,45.137,45.781,.312,0xc5cac7)
  }
  if(k.far)return
  for(const v of [41.831,42.037,45.663]){
    side.box(0,side.span,v,v+.084,.41,.486,0x6c8788,'metal')
  }
  const roof=plan([[75.638,-31.003],[86.739,-31.003],[86.739,-33.322],[75.534,-33.322]])
  cap(k,roof,41.534,0x89afaf,false,'balustrade')
  for(let d of [2.448,2.358,.119])face.box(-.479,face.span+.316,41.377,41.512,d,.083,aluminium,'metal')
  for(let n=0;n<=6;n++){
    const u=face.span*n/6
    face.box(u-.049,u+.044,41.388,41.541,2.474,2.481,aluminium,'metal')
    if(n%2===0){
      k.line(face.point(u,41.53,2.32),face.point(u,45.637,.132),.038,white)
      k.line(face.point(u,41.53,1.083),face.point(u,45.634,.136),.03,white)
    }
  }
  for(let u of [1.683,5.293,8.835])face.light(u,41.353,1.314,1.163,court)
  for(let v of [6.476,10.071,13.487])side.light(v,45.32,.331,1.172,38.015)
  if(k.detail)brand(k,side)
  k.block(66.692,78.524,5.811,21.923,57.409,60.673,0xb6b8b6,aluminium)
  k.block(70.624,75.331,-12.161,25.589,57.429,58.773,white,0xd8d8d1)
  for(const v of [-25.194,-9.11,3.912,18.317]){
    condenser(k,78.782,82.644,v,v+1.958,57.417,58.172)
  }
  for(const u of [67.173,77.44])condenser(k,u-.633,u+1.717,10.274,12.612,60.651,61.698)
}

function westWing(k){
  cap(k,west,57.328,0xc4c4c0)
  cap(k,west,37.443,iron,true)
  for(const [x,z,u,v] of west.sides){
    const F=facade(k,x,z,u,v),w=F.span
    if(w<1.205){
      F.box(0,w,37.561,57.361,.013,.196,white,'metal')
      continue
    }
    const courtSide=x===63.312
    const bookSide=z===-44.962&&v===-41.345
    const bridge=x===38.963&&u===38.963
    const tank=x===40.118||x===47.024&&u===40.118
    const n=Math.ceil(w/1.44)
    F.face(0,w,36.916,38.108,.002,plinth)
    if(courtSide)shop(k,F,'Munchy Mart',0xaa2528,1,court,41.916,{right:Math.min(w,13.69)})
    else F.face(0,w,37.984,41.924,-.006,oxide)
    if(courtSide&&w>13.69)F.face(13.647,w,37.993,41.92,.021,slate)
    if(bookSide)shop(k,F,'CAMPUS BOOKS',0x0a5049,15,41.29,45.391,{style:'backlit'})
    else if(courtSide)shop(k,F,'Unichem   Pharmacy',0x397251,7,41.921,45.512)
    else curtain(k,F,n,1,2)
    if(bridge){
      shop(k,F,'PB Tech',0x264064,0,45.6,48.926,{left:.09,right:8.61})
      F.face(8.604,w,45.577,49.437,-.118,slate)
    }else if(tank)shop(k,F,'TANK',0x2d3b2f,2,45.6,48.986)
    else curtain(k,F,n,2,3)
    for(let j=3;j<5;j++){
      const y=levels[j],h=levels[j+1]
      F.glass(0,w,y+.761,h-.747,-.081,2,2+j)
      F.box(-.007,w+.014,y-.518,y+1.079,.033,.163,j===4?0xc8ccca:white,'metal')
      F.box(-.007,w+.014,h-.761,h+.036,.029,.191,white,'metal')
      if(k.far)continue
      verticals(k,F,.022,w-.028,y+.956,h-.732,.008,iron,n,.056)
      verticals(k,F,.057,w-.048,y-.462,y+1.067,.047,0x8d9695,n,.025)
    }
    for(const y of [41.908,45.578,49.428,57.259])F.box(-.018,w+.018,y-.183,y+.068,.171,.243,flashing,'metal')
    if(!k.far&&courtSide)for(let i=0;i<4;i++){
      const p=F.point(2.32+3.197*i,38.042,.172)
      support(k,p[0],p[2],37.865,49.428,.176,white)
    }
  }
  k.block(47.72,53.711,-17.651,-1.816,57.241,60.339,white,0xc4c3bb)
  if(k.far)return
  for(const u of [48.368,50.92]){
    for(const v of [-16.868,-14.922,-12.977])condenser(k,u,u+1.943,v,v+1.671,60.296,60.892)
  }
  k.block(40.732,42.778,-11.741,20.561,57.312,58.387,0xc1c4bf,white)
}
function vestibule(k){
  cap(k,atrium,57.268,0x667c84,false,'balustrade')
  const f=facade(k,68.502,-23.647,63.836,-23.262)
  const h=facade(k,54.35,15.347,60.303,15.411)
  for(const [F,y] of [[f,38.036],[h,45.6]]){
    const j=F===f?0:2,w=F.span
    curtain(k,F,4,j)
    for(const x of [.055,w-.063])F.box(x-.075,x+.075,y,57.389,.118,.538,white,'metal')
    F.box(.117,w-.13,y+2.445,y+3.113,.182,.436,navy)
    F.label('Kate Edger Information Commons',w*.5,y+2.811,.194,w-.351,.371,pale,navy,'backlit')
    F.box(.653,w-.658,y+.041,y+.097,.189,.244,silver,'metal')
    F.box(.712,w-.718,y+1.003,y+1.054,.134,.056,white,'metal')
    for(const x of [.67,w-.67,w*.5])F.box(x-.041,x+.038,y,y+2.563,.161,.073,aluminium,'metal')
  }
  const roof=plan([[63.864,-23.328],[63.029,-29.392],[69.692,-29.565],[68.179,-23.597]])
  cap(k,roof,41.864,0x8da9ae,false,'balustrade')
  for(const [a,b,c,d] of roof.sides)k.line([a,41.801,b],[c,41.801,d],.139,silver)
  k.block(63.744,68.414,-29.54,-23.222,37.724,38.039,plinth,0xa29b90)
  if(k.far)return
  for(let i=0;i<5;i++){
    const z=-24.111-i*1.217
    k.line([63.84+i*-.16,41.817,z],[68.393+i*.253,41.817,z-.225],.078,slate)
    if(i===2||i===4)f.light(f.span*.5,41.737,1.072+i*1.129,1.742,court)
  }
}
export function kateEdger(k){
  eastWing(k)
  westWing(k)
  vestibule(k)
}
