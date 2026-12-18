import {facade,mid} from './university-library-kit.js'

// Te Herenga Mātauranga Whānui, building 109. Footprint and the two
// original additions come from OSM. Levels and fascia positions were
// independently fitted to the NZ24 Auckland cloud, BA32_1000_3604.
const shell=0xb9b7ac,precast=0xa9aaa4,cream=0xdadbd4,aluminium=0xb2b7b7
const flashing=0x717778,seal=0x343537,glass=0x32424b,ink=0x272c35
const dark=0x383c42,fascia=0x55585d,weathered=0x858681,soft=0xe7e4d9
const copper=0xb48651
const bands=[53.05,56.623,60.196,63.771,67.341,71.033]

// The projecting sun shades are well in front of the ribbon windows.
// Their depth and the shadow they cast distinguish the tower from the
// glazed podium. Thin tie rods stop at the underside of the parapet.
function ribbons(k,F,bays){
  const w=F.span
  for(let i=0;i+1<bands.length;i++){
    const y=bands[i],h=bands[i+1],top=i===4
    const sill=y+(top?.827:.952)
    F.box(0,w,y-.13,sill,-.361,.585,precast,'plaster')
    F.glass(0,w,sill,h-.233,-.389,1,8+i,glass)
    if(!top){
      F.box(-.924,w+.924,y-.143,y+.037,.913,1.477,cream,'metal')
      F.box(-.887,w+.887,y-.832,y-.117,.918,.147,0xd1cec3,'metal')
      if(k.detail)F.box(-.88,w+.88,y-.071,y+.048,.956,.072,aluminium,'metal')
    }
    if(k.far)continue
    F.box(0,w,h-.286,h-.124,-.32,.213,ink,'metal')
    F.box(0,w,sill-.046,sill+.073,-.318,.192,ink,'metal')
    F.posts(0,w,sill,h-.173,-.347,bays*3,.06,.096,ink)
    F.posts(0,w,y-.081,h-.185,-.27,bays,.433,.46,precast)
    if(k.detail){
      F.box(0,w,mid(sill,h)+.015,mid(sill,h)+.075,-.319,.102,ink,'metal')
      for(let n=0;n<bays;n++){
        const x=w*n/bays
        F.box(x+.321,x+.369,sill,h-.212,-.26,.072,aluminium,'metal')
        if(top){
          F.box(x,x+.099,y+.814,y+1.291,.345,.116,aluminium,'metal')
          F.box(x,x+.131,h-.267,h-.072,.793,1.245,ink,'metal')
        }
      }
    }
    if(top){
      F.box(0,w,y+1.221,y+1.285,.342,.064,aluminium,'metal')
      F.box(0,w,h-.072,h+.214,.936,1.242,cream,'metal')
    }
  }
  F.posts(0,w,53.043,71.195,.778,bays,.083,.088,aluminium)
  if(!k.coarse)F.posts(w/(2*bays),w-w/(2*bays),53.043,67.4,.778,bays-1,.046,.074,aluminium)
}

function tower(k){
  const l=.269,r=59.709,a=-17.452,c=-.254
  const sides=[[l,c,r,c,10],[r,a,l,a,10],[r,c,r,a,3],[l,a,l,c,3]]
  k.block(l+.59,r-.59,a+.569,c-.551,52.63,71.067,seal,weathered)
  for(const [x,z,u,v,n] of sides)ribbons(k,facade(k,x,z,u,v),n)
  k.block(l-.972,r+.962,a-.936,c+.955,71.216,71.475,cream,0xe2e0d9)
  k.block(l-.761,r+.711,a-.739,c+.724,71.471,71.566,flashing,0xd3d2c7)
  // Lift and stair core on the Alfred Street side.
  k.block(20.892,37.384,-.821,3.218,43.238,72.837,0xc4c1b6,shell)
  k.block(26.742,33.553,3.212,4.771,43.379,72.92,0xb9b9b0,shell)
  k.block(22.706,38.02,-17.664,1.037,71.5,75.536,shell,cream)
  for(const [x,z,u,v] of [[22.706,1.034,38.02,1.034],[38.02,-17.643,22.706,-17.643]]){
    const F=facade(k,x,z,u,v),w=F.span
    F.box(0,w,74.818,75.746,.467,.563,cream,'metal')
    F.box(0,w,71.911,74.447,.081,.176,0xa29d93,'plaster')
    F.posts(.088,w-.088,71.656,74.694,.158,5,.211,.194,cream)
    F.glass(.071,w-.071,75.693,77.323,-.248,1,17)
    F.posts(0,w,75.513,77.357,.039,9,.079,.086,seal)
  }
  k.block(22.944,37.922,-17.325,.713,75.21,77.43,0x434746,flashing)
  k.block(22.273,38.421,-18.222,1.627,77.312,77.612,cream,0xe1ded7)
  k.block(40.744,57.627,-13.662,-7.558,71.521,73.347,shell,0xc9c5b9)
  if(k.far)return
  for(let j=0;j<3;j++){
    const u=27.315+j*2.571
    k.block(u-1.018,u+1.018,-10.814,-4.42,77.59,79.263,flashing,precast)
    for(let z of [-6.004,-8.772]){
      k.block(u-1.107,u+1.108,z-1.219,z+1.218,79.264,79.537,precast,weathered)
      k.place(u,z,0,b=>{
        b.pipe([0,79.513,0],[0,80.211,0],.883,flashing,'metal',.756,k.near?16:8)
        b.pipe([0,80.205,0],[0,80.271,0],.694,0x343431,'metal',.693,12)
      })
    }
  }
  for(const z of [-9.339,-11.705])k.line([38.81,71.984,z],[42.277,71.984,z],.57,aluminium)
  const face=facade(k,26.743,4.772,33.549,4.772)
  face.glass(1.276,5.56,48.474,67.815,.047,1,11,0x252e33)
  face.posts(1.246,5.572,48.445,67.924,.126,3,.111,.124,seal)
  for(const y of bands)face.box(1.251,5.575,y-.475,y+.185,.169,.223,shell,'metal')
}

// Two levels of charcoal-framed curtain wall with short fanlights,
// opaque off-white spandrels and irregular exposed mullion widths.
function podiumGlass(k,F,bays,faceColumns=true){
  const w=F.span,pitch=w/bays
  F.box(0,w,46.679,47.335,.103,.689,cream,'metal')
  F.box(0,w,52.84,53.486,.117,.759,cream,'metal')
  for(const [y,h,i] of [[47.32,49.714,1],[50.42,52.887,2]]){
    F.glass(0,w,y,h,.026,0,i)
    if(k.far)continue
    F.box(0,w,h-.055,h+.036,.084,.093,seal,'metal')
    F.box(0,w,y-.031,y+.054,.079,.109,seal,'metal')
    if(k.detail)F.box(0,w,h-.644,h-.588,.078,.087,seal,'metal')
  }
  F.box(0,w,49.702,50.427,.025,.089,0xe4e7e4,'metal')
  F.posts(.032,w-.032,47.201,52.991,.095,bays,.065,.111,ink)
  if(k.far)return
  for(let j=0;j<bays;j++){
    const x=j*pitch
    if(faceColumns&&j%5===1){
      const a=x+.047,c=x+pitch*.627
      F.box(a,c,47.31,49.717,.066,.074,0x39414c,'metal')
      F.box(a,c,50.402,52.873,.066,.074,0x46505a,'metal')
      F.box(c,c+.049,47.32,52.891,.085,.081,seal,'metal')
    }else if(!k.coarse){
      const i=j%3===1?.429:.673
      const u=x+pitch*i
      F.box(u-.022,u+.022,47.338,49.134,.084,.061,ink,'metal')
      if(j%4!==0)F.box(u-.022,u+.022,50.437,52.316,.084,.061,ink,'metal')
      if(j%4===1)F.box(x,x+.44*pitch,48.41,48.453,.098,.064,ink,'metal')
    }
  }
  if(!k.coarse){
    F.box(0,w,46.632,46.687,.101,.984,aluminium,'metal')
    F.box(0,w,53.047,53.136,.16,.214,flashing,'metal')
  }
}

function lowerWall(k,F,n,door=false){
  const w=F.span,pitch=w/n
  F.box(0,w,38.04,43.892,-.438,.878,fascia,'plaster')
  F.glass(0,w,43.882,46.649,-.451,0,0,0x29434d)
  F.posts(.178,w-.198,42.391,46.782,-.302,n,.385,.494,dark)
  if(k.far)return
  F.box(0,w,45.941,46.027,-.389,.086,ink,'metal')
  F.box(0,w,43.827,43.949,-.364,.135,seal,'metal')
  if(k.detail){
    F.posts(.042,w-.042,43.847,46.648,-.413,n*3,.058,.117,seal)
    for(let j=0;j<n;j++){
      if(j%2)continue
      F.box(j*pitch+.373,j*pitch+pitch*.89,42.779,43.573,-.397,.143,0x282c32,'metal')
      for(let k=0;k<8;k++){
        const h=42.82+k*.091
        F.box(j*pitch+.365,j*pitch+pitch*.89,h,h+.033,-.369,.102,flashing,'metal')
      }
    }
  }
  if(door){
    const x=w*.5
    F.box(x-2.625,x+2.625,43.641,46.603,-.282,.187,ink)
    for(let i of [-1,1]){
      const a=x+i*1.158
      F.glass(a-1.137,a+1.137,43.631,46.346,-.216,0,0)
      F.box(a-.092,a+.091,44.501,44.638,-.108,.119,aluminium,'metal')
    }
    F.box(x-3.224,x+3.224,46.174,46.337,1.009,1.566,weathered,'metal')
    F.label('109    General Library',x,45.91,-.173,3.267,.363,cream,ink)
    F.light(x,46.129,.083,1.801,43.538)
  }
}

// Projecting folded precast fins on the Barracks and Alfred wings.
// The deep returns stop the ceiling from reading as a solid parapet.
function fins(k,F,count){
  const w=F.span
  F.box(0,w,46.82,53.377,-.041,.453,precast,'plaster')
  F.glass(.003,w-.003,46.831,47.646,.022,0,1)
  F.box(0,w,47.618,47.753,.113,.57,aluminium,'metal')
  F.box(0,w,53.178,53.504,.029,.227,flashing,'metal')
  const strips=count*3
  for(let i=0;i<strips;i++){
    const l=w*i/strips,r=w*(i+1)/strips
    F.box(l+.026,r-.029,47.71,53.367,.322,.353,i%3===1?0xc3c5bf:0xd4d4ce,'plaster')
    if(!k.coarse)F.box(l,r-.193,47.617,47.701,.409,.473,aluminium,'metal')
  }
  for(let i=0;i<count;i++){
    const a=w*i/count,r=w*(i+1)/count
    const p=F.point
    k.face(cream,p(a+.621,54.582,.084),p(r-.412,54.582,.084),
      p(r-.077,53.403,.127),p(a+.051,53.403,.127))
    F.box(a+.631,r-.421,54.556,54.723,.094,.519,cream,'metal')
  }
  F.posts(0,w,46.813,47.923,.182,count,.107,.185,seal)
}
function ribs(k,l,r,a,c,n){
  if(k.far)return
  const pitch=(r-l)/n
  for(let i=0;i<n;i++){
    const p=l+i*pitch,q=p+pitch
    const b=[p+.607,54.593,a],d=[q-.462,54.593,a]
    const h=[p+.607,54.593,c],e=[q-.462,54.593,c]
    k.face(0xa3a29b,[p,53.492,c],h,b,[p,53.492,a])
    k.face(0xb1b1ab,h,e,d,b)
    k.face(0xa8a8a0,e,[q,53.492,c],[q,53.492,a],d)
    if(k.detail)k.block(p+.581,p+.646,a,c,54.566,54.688,shell)
  }
}

function podium(k){
  // Preserve the L-shaped courtyard and the later north wing.
  const plan=[
    [-15.456,25.665,-29.932,12.099],
    [20.697,46.714,-43.998,-29.929],
    [25.663,59.367,-31.253,-.014]
  ]
  for(const [l,r,a,v] of plan){
    k.block(l+.716,r-.721,a+.722,v-.732,46.496,53.11,ink,precast)
    k.block(l,r,a,v,53.115,53.558,aluminium,0xb8b6af)
    k.block(l,r,a,v,46.599,46.778,shell)
  }
  k.block(-14.761,25.012,-29.272,11.377,37.974,46.628,fascia)
  k.block(25.012,47.82,-29.272,-.642,37.974,46.628,fascia)
  k.block(21.584,46.086,-43.202,-29.121,38.001,46.691,fascia)
  k.block(47.184,58.444,-30.713,-24.121,38.001,46.678,fascia)
  k.block(47.627,58.47,-7.595,-.616,38.001,46.678,fascia)
  k.block(-14.431,58.45,-29.633,-.751,37.881,41.444,dark)
  const podiumSides=[
    [-15.472,-29.912,-15.472,12.053,11,true],
    [-15.472,12.053,25.59,12.053,11],
    [25.59,12.053,25.59,3.142,6],
    [37.302,.029,59.332,.029,14],
    [46.61,-31.244,46.61,-43.951,8],
    [46.61,-43.951,20.729,-43.951,7,true],
    [20.729,-43.951,20.729,-29.912,10],
    [20.729,-29.912,-15.472,-29.912,21],
    [59.332,-31.244,46.61,-31.244,9]
  ]
  for(const [x,z,u,v,n,solid] of podiumSides){
    const F=facade(k,x,z,u,v)
    if(solid)fins(k,F,n)
    else podiumGlass(k,F,n)
    lowerWall(k,F,Math.max(2,Math.round(F.span/5.992)),solid&&x<0)
  }
  ribs(k,-15.472,25.605,.203,12.046,11)
  ribs(k,20.719,46.617,-43.935,-30.087,7)
  ribs(k,-13.791,20.648,-29.981,-18.238,10)
  k.block(-12.64,-5.431,-23.143,-4.564,53.286,56.761,shell,0xc5c4c0)
  for(const x of [-12.028,-8.914,-5.953])k.block(x-.367,x+.364,-23.427,-4.342,56.715,57.106,aluminium)
}

const threshold=41.516,main=43.464
const stairLength=4.552,stairFront=56.234,stairBack=stairFront-stairLength
const columns=[8.134,11.626]
const binders=[0x4e6a6f,0x95594c,0xc5a059,0xddd8c4,0x694a43,0x8b9d9f,0x454e65,0x566044]
function shelves(k,F,l,r,y,d){
  F.box(l,r,y,y+2.207,d-.195,.282,0x564337)
  const count=Math.round((r-l)/1.051)
  for(let j=0;j<7;j++){
    const a=y+.11+j*.321
    F.box(l,r,a,a+.034,d,.314,copper)
    if(j===6)continue
    for(let i=0;i<count*13;i++){
      const u=l+(r-l)*(i+.13)/(13*count)
      const key=(i*241+j*127+i*j*413)%169
      if(key%17===0)continue
      const w=(r-l)/(13*count)*.945
      const q=d-.029-key*.00019,h=a+.239+(key%13)*.005
      if(k.near)F.box(u,u+w,a+.034,h,q,.149,binders[key%8])
      else F.face(u,u+w,a+.034,h,q,binders[key%8],'libraryAisle')
    }
  }
  F.posts(l,r,y+.045,y+2.117,d,count,.058,.357,copper)
}
function foyer(exterior){
  const k=exterior.interior(),F=facade(k,59.332,.029,59.332,-31.244)
  // Broad internal stair visible through the Alfred Street entrance.
  // The usable lobby ends at the upper landing and service desk.
  const y=threshold
  k.block(47.649,59.553,-24.244,-7.46,41.163,y,flashing,0x606064,true)
  k.block(56.821,59.52,-18.291,-11.704,y,y+.012,0x444344,0x404345,true)
  k.block(47.764,51.69,-15.83,-7.586,y,main,0x736f69,0x8f8c84,true)
  k.block(47.76,58.85,-24.058,-7.441,46.436,46.623,0xdeddd3)
  for(let side of columns){
    k.line([stairFront+.18,y+.957,-side],[stairBack,main+.957,-side],.061,aluminium)
    k.line([stairBack,main+.957,-side],[48.311,main+.957,-side],.061,aluminium)
    for(let j=0;j<=4;j++){
      const x=stairFront-j*stairLength/4,h=y+(main-y)*j/4
      k.block(x-.03,x+.03,-side-.033,-side+.033,h-.062,h+.957,aluminium)
    }
    k.skin('balustrade',0xb3d3c9,[stairFront,y+.094,-side],[stairBack,main+.094,-side],
      [stairBack,main+.927,-side],[stairFront,y+.927,-side])
  }
  k.block(stairBack,stairFront,-11.61,-8.161,40.473,y,0x6b6962)
  for(let i=0;i<12;i++){
    const x=stairFront-i*stairLength/12,h=y+(i+1)*(main-y)/12
    k.block(x-stairLength/12,x,-11.612,-8.162,y,h,0x706d66,0xb5b2a9)
    k.block(x-.046,x+.003,-11.612,-8.162,h-.014,h+.009,0xd6d2bf)
  }
  k.block(48.128,51.651,-15.883,-15.777,main,main+1.059,0x544d45)
  k.block(51.605,51.726,-15.841,-11.607,main,main+1.071,0x9f9b94)
  k.block(51.581,51.785,-15.841,-11.607,main+1.047,main+1.122,aluminium)
  F.box(7.583,24.417,y,46.452,-11.331,.332,0xd9d6ce)
  k.block(48.019,58.849,-7.824,-7.416,y,46.516,0xd1d0c4)
  k.block(48.019,58.849,-24.325,-23.837,y,46.516,0xd1d0c4)
  F.label('Student Hub',10.821,45.927,-11.267,3.305,.339,soft,0x1f3456,'backlit')
  F.box(8.063,11.848,main,main+2.256,-11.193,.312,seal)
  F.glass(8.124,11.766,main+.13,main+2.166,-11.08,0,4)
  shelves(k,F,16.467,23.617,y,-10.497)
  for(const x of [49.246,52.394,55.548,58.015]){
    for(const v of [-9.463,-12.784,-16.102,-19.382,-22.773]){
      k.block(x-1.101,x+1.102,v-.089,v+.098,46.358,46.435,aluminium)
      k.place(x,v,0,b=>{
        if(x===52.394||x===58.015)b.box(0,46.333,0,2.078,.027,.119,0xfff5ed,'archLantern')
        else b.box(0,46.334,0,2.079,.031,.159,0xe9e8d5,'paint')
      })
    }
    F.light(x<51?12.783:16.192,46.342,x-59.332,1.087,x<51?main:y)
  }
  // Front-of-house timber counter, two terminals and an information panel.
  k.block(53.018,54.155,-23.151,-17.456,y,y+1.051,0x93683f)
  k.block(52.971,54.316,-23.322,-17.309,y+1.05,y+1.106,ink,0xb9af9b)
  for(let v of [-21.754,-18.584]){
    k.block(53.478,53.634,v-.061,v+.061,y+1.116,y+1.434,ink)
    k.block(53.474,53.621,v-.394,v+.394,y+1.26,y+1.693,ink)
    k.block(53.627,53.659,v-.327,v+.327,y+1.29,y+1.65,0x245584)
    F.label('Sign in',-v+.029,y+1.473,-5.658,.394,.069,soft,0x245584,'backlit')
    k.block(53.821,54.014,v-.311,v+.323,y+1.106,y+1.138,seal)
    for(let i=0;i<3;i++)k.block(53.84+i*.049,53.874+i*.049,v-.278,v+.277,y+1.138,y+1.153,0x454e56)
  }
  F.box(17.346,22.725,45.237,45.763,-5.286,.142,ink)
  F.label('Click and Collect',20.039,45.493,-5.209,4.026,.322,soft,ink,'backlit')
  F.box(17.512,23.139,y+.017,y+.161,-5.172,.241,seal)
  for(let j=0;j<54;j++){
    const a=17.546+j*.102
    F.box(a,a+.098,y+.154,y+1.035,-5.15,.084,
      [0xa77a4f,0xbd8b5e,0xa6784f,0xad8259,0xa97d56][(j*23+j*j*19)%5])
  }
  const wall=facade(k,48.123,-23.818,58.786,-23.818)
  wall.box(.119,10.632,y,y+.146,.029,.049,seal)
  wall.box(.961,3.682,y,y+2.189,.064,.102,0x343637)
  wall.glass(1.044,3.599,y+.159,y+2.092,.084,2,1)
  wall.box(2.261,2.346,y+.018,y+2.091,.122,.064,aluminium)
  wall.box(1.648,2.826,y+2.26,y+2.584,.192,.339,seal)
  wall.label('EXIT',2.211,y+2.419,.204,.846,.24,soft,0x217753,'backlit')
  for(let i=0;i<3;i++){
    const a=5.411+i*1.581
    wall.box(a,a+1.359,y+.493,y+2.321,.111,.124,seal)
    wall.face(a+.035,a+1.316,y+.538,y+2.282,.114,0xe6e4d8,'libraryAisle')
    const bg=[0x2a4b7b,0xd05841,0x527d6b][i]
    wall.box(a+.078,a+1.285,y+1.003,y+2.226,.138,.044,bg)
    wall.label(['Short Loan','Student Hub','Study spaces'][i],a+.677,y+2.013,.148,1.113,.169,soft,bg,'backlit')
    for(let j=0;j<5;j++){
      const h=y+.611+j*.067
      wall.box(a+.196,a+1.191-.071*(j%3),h,h+.013,.152,.041,0x555c6c)
    }
    for(let j=0;j<6;j++){
      const x=a+.211+j*.14
      wall.box(x,x+.107,y+1.121,y+1.25+.093*((j*3+i)%7),.141,.043,0xe4e2d7)
    }
  }
  for(const side of [17.644,22.385])F.box(side-.021,side+.021,45.701,46.496,-5.34,.041,flashing)
}

function front(k){
  const F=facade(k,59.332,.029,59.332,-31.244),w=F.span
  podiumGlass(k,F,23)
  const low=threshold
  F.box(0,w,44.087,44.388,-.411,.349,fascia,'plaster')
  F.box(0,w,46.372,46.783,-.161,.572,seal,'metal')
  for(const [l,r] of [[0,7.689],[23.508,w]]){
    F.box(l,r,37.923,44.156,-.349,.687,dark,'plaster')
    F.glass(l+.116,r-.097,44.393,46.641,-.391)
  }
  F.box(7.692,23.324,43.831,44.423,1.243,1.852,fascia,'metal')
  F.label('General Library    Te Herenga Mātauranga Whānui',15.498,44.138,1.257,11.418,.351,
    0xbfbeb4,fascia,'backlit')
  for(let n=0;n<=4;n++){
    const x=.335+n*(w-.66)/4
    F.box(x-.359,x+.361,n===2?44.417:38.301,46.843,-.062,.751,fascia,'plaster')
  }
  F.box(.312,7.76,43.789,44.169,.574,1.11,ink,'metal')
  F.box(.778,6.926,41.42,43.852,-.161,.388,fascia)
  F.box(1.065,6.601,42.064,43.711,-.077,.108,0xc0cdc7)
  F.box(1.072,6.617,43.376,43.704,-.024,.132,0x23436b)
  F.label('Library',3.844,42.87,.056,5.54,1.65,soft,0x23436b,'campus')
  if(k.detail){
    for(let n=0;n<16;n++){
      const h=41.313+n*.114
      F.box(24.663,w-.519,h,h+.056,-.287,.139,0x24282f,'metal')
    }
    F.box(24.639,w-.502,41.308,43.211,-.325,.066,0x141d24)
    for(const a of [9.811,15.523,20.828])F.light(a,43.785,.49,1.171,threshold)
    foyer(k)
  }else F.glass(7.731,23.583,41.462,46.635,-.631,0,0)
  if(k.far)return
  F.box(7.934,23.421,43.734,43.862,-.182,.391,ink,'metal')
  for(const [l,r]of [[8.201,12.119],[17.843,23.003]]){
    F.face(l,r,low,43.766,-.317,0x98bdc3,'balustrade')
    F.box(l,r,low,low+.071,-.196,.173,aluminium,'metal')
    F.posts(l,r,low,43.77,-.193,3,.055,.162,aluminium)
    F.box(l,r,42.568,42.609,-.172,.052,0xdfddd5)
  }
  F.face(8.144,23.091,44.394,46.687,-.299,0x9db7bc,'balustrade')
  F.posts(8.144,23.091,44.339,46.683,-.242,6,.052,.097,ink)
  F.box(8.143,23.118,46.063,46.117,-.22,.074,ink,'metal')
  for(const [l,r] of [[10.823,13.132],[16.802,19.113]]){
    F.face(l,r,low+.067,43.728,-.108,0x9fc0bc,'balustrade')
    F.box(l,r,low,low+.072,-.021,.122,aluminium,'metal')
    F.box(l,r,low+1.023,low+1.078,-.016,.032,0xe7daba)
    for(let i=0;i<8;i++){
      const x=l+.087+i*.279
      F.box(x,x+.131,low+1.256,low+1.299,-.026,.03,0xdeddce)
    }
  }
  for(const a of [10.849,13.118,16.816,19.077]){
    F.box(a-.061,a+.061,low,43.774,-.122,.182,aluminium,'metal')
    F.box(a-.083,a+.083,42.446,42.562,-.031,.089,0x438775,'metal')
  }
  // Flush apron at the opening. The retaining wall and forecourt
  // paving beyond the recess are generated with the streetscape.
  k.block(59.501,60.119,-18.022,-11.819,41.315,low,aluminium)
}

export function generalLibrary(k){
  podium(k)
  tower(k)
  front(k)
}
// Public recess, ground-floor lobby and internal stair. Keep the
// building's other doors closed, including the back of the landing.
export function libraryLobby(u,v,r=0){
  return u>=48.29+r&&u<60.61&&(
    u<58.825-r&&v> -23.513+r&&v< -7.883-r||
    v> -16.715+r&&v< -13.194-r)
}
export function lobbyFloor(u,v){
  if(!libraryLobby(u,v))return null
  if(u<=stairBack&&v> -15.831)return main
  if(u<stairFront&&v< -8.134&&v> -11.626){
    const t=Math.ceil((stairFront-u)*12/stairLength)
    return threshold+(main-threshold)*t/12
  }
  return threshold
}
export function lobbyBlocked(u,v,r){
  if(!libraryLobby(u,v,r))return true
  if(u>52.963-r&&u<54.302+r&&v< -17.29+r)return true
  if(u<stairBack+r&&Math.abs(v+15.831)<r+.094)return true
  if(u<stairFront+r){
    for(let a of columns)if(Math.abs(v+a)<r+.039)return true
  }
  return Math.abs(u-stairBack)<.114+r&&v< -11.58+r&&v> -15.91-r
}
