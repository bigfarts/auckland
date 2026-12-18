// Building 303 as reclad by Architectus, with a projecting stack of
// breakout rooms, a V-braced sunshade on the Albert Park side and a
// separate steel gantry for each of the surveyed groups of extract flues.
// https://www.archdaily.com/620142/building-303-architectus
import {walls,rectangle,elevation,roof,duct,black,steel,slate,silver,ivory,zinc} from './university-science-parts.js'
import {studentPlaza} from './university-science-plaza.js'
import {princesWest,edge,front,end} from './university-science-princes.js'

const ash=0xc4c4bd,bronze=0x765549,smoke=0x465253
const deck=54.841,base=54.963,cap=75.311
const top=-86.538,bottom=-22.694,west=-105.122,east=-91.179
const slit=[-64.346,-55.355]
const paneWidth=(bottom-top)/11
const storey=(cap-base)/6

function lowWing(f){
  const plan=[[front,end],[-109.611,-16.725],[-106.9,-22.455],[-90.973,-22.455],[-90.973,edge],[front,edge]]
  const [s,wedge,back,e,n,w]=walls(f,plan)
  princesWest(f,w)
  const cut=-97.79
  n.panel(0,n.w,37.68,55.674,0,bronze,22)
  e.panel(0,e.w,35.792,deck,0,bronze,22)
  for(const face of [s,wedge,back]){
    face.panel(0,face.w,34.619,55.684,0,bronze,22)
    face.pane(.169,face.w-.173,38.504,44.224,.026,smoke,Math.round(face.w/2.19),2,1,16)
  }
  for(const face of [s,wedge,n]){
    const start=face===n?-90.973-cut+1.393:.103
    for(const h of [47.721,51.544,54.668]){
      face.pane(start,face.w-.07,h-.946,h,.041,0x41565e,Math.max(1,Math.round((face.w-start)/1.755)),1,1,41)
      if(!f.coarse){
        face.bar(start,h,face.w,h,.073,.089,0x352d2c)
        face.bar(start,h-.95,face.w,h-.95,.09,.113,ash)
      }
    }
  }
  if(!f.far)for(const side of [n,w,s])side.bar(0,55.643,side.w,55.643,.018,.126,ash,.43)
  const pair=[plan[0],plan[1],plan[2],[front,-22.455]]
  roof(f,pair,deck,0xb4b3ae)
  roof(f,rectangle(front,edge,-90.973,-22.455),deck,0xb5b4ae)
  if(!f.coarse){
    for(const a of [front+.274,-106.445]){
      f.box(a,deck,-54.907,.198,.53,67.395,0x949693)
      if(f.close)for(let j=-87.1;j< -23.5;j+=1.454){
        f.line([a,deck+.41,j],[a,deck+1.042,j],.032,steel)
      }
      f.box(a,deck+1.038,-54.907,.049,.06,67.297,zinc)
    }
  }
}

function offices(f,face,bays,braced){
  const w=face.w
  face.pane(0,w,deck,cap,0,braced?0x354853:0x485d69,bays*4,6,0,194)
  if(f.far)return
  const projection=braced?1.034:.447
  for(let i=0;i<6;i++){
    const h=base+storey*i
    face.panel(0,w,h-.15,h+(braced?.885:.537),.021,braced?0x9faaa9:0xbfc4c0)
    if(!f.coarse){
      face.panel(0,w,h+.714,h+.788,.028,slate)
      face.panel(0,w,h+2.282,h+2.351,.034,slate)
      face.panel(0,w,h+.11,h+.209,.127,steel)
      for(let j=1;j<2*bays;j++)face.panel(j*w/(2*bays)-.056,j*w/(2*bays)+.056,h+.206,h+storey,.071,j%2?slate:0x666863)
    }
    if(!braced)continue
    // Deep white spandrels stand away from each of the operable bands.
    const y=h+2.326
    face.panel(0,w,y,y+.807,projection,ivory,22)
    if(!f.coarse){
      f.face(0xc5c7c4,face.at(0,y+.813,projection),face.at(w,y+.813,projection),
        face.at(w,y+.813,.012),face.at(0,y+.813,.012),25)
      f.face(0x676e6c,face.at(0,y,.018),face.at(w,y,.018),
        face.at(w,y,projection),face.at(0,y,projection),25)
      face.bar(0,h+.198,w,h+.198,projection,.119,slate,.111)
      face.bar(0,h+.314,w,h+.314,projection,.153,silver,.174)
    }
  }
  for(let j=0;j<bays;j++){
    const a=j*w/bays,p=a+w/(2*bays)
    face.panel(p-.155,p+.155,deck,cap,.155,0x515658)
    if(braced){
      const z=projection+.073
      face.bar(p,base,p,cap-2.918,z,.093,silver,.202)
      const q=cap-2.956
      for(const dir of [-1,1])face.bar(p,q,p+dir*w/(2*bays),cap-.059,z,.162,ivory,.138)
      if(!f.coarse)for(let i=0;i<6;i++){
        const y=base+.24+i*storey
        face.bar(p,y-.126,p,y+.197,z,.208,ash,.266)
      }
    }
  }
  if(!braced)return
  face.bar(0,cap-.071,w,cap-.071,projection,.159,silver,.583)
  if(!f.coarse)for(let k=0;k<4;k++)face.bar(0,cap-.252-.153*k,w,cap-.252-.153*k,projection,.063,zinc,.257)
}

function balcony(f){
  const rect=rectangle(-107.661,slit[0],west+.078,slit[1])
  const [s,,n,w]=walls(f,rect)
  const t=71.642
  for(const e of [s,n,w]){
    const bays=e===w?5:1
    e.pane(0,e.w,deck,t,.023,0x3e5956,bays,5,0,227)
    if(f.far)continue
    e.posts(0,e.w,deck,t,bays,.091,.058,steel,.106)
    for(let k=0;k<5;k++){
      const y=deck+(t-deck)*k/5
      e.panel(0,e.w,y,y+.33,.045,0x728b7d,25)
      if(!f.coarse){
        e.bar(0,y,e.w,y,.113,.074,zinc)
        e.bar(0,y+.33,e.w,y+.33,.113,.061,steel)
      }
    }
  }
  roof(f,rect,t,0x9ea7a4)
}

function rooftop(f){
  for(const [v,y] of [[-73.938,79.568],[-34.494,80.012]]){
    const q=rectangle(-102.116,v-4.774,-94.046,v+4.774)
    for(const side of walls(f,q)){
      side.panel(0,side.w,cap-.237,y,0,0x96948d,22)
      if(!f.coarse){
        side.panel(.278,side.w-.278,cap+.121,y-.4,.054,0x766e60,25)
        side.posts(.312,side.w-.307,cap+.103,y-.259,9,.09,.074,zinc)
        side.panel(.111,side.w-.11,y-.223,y,.087,silver)
      }
    }
    roof(f,q,y,0x9a9a96)
    f.box(-98.08,y,v,8.261,.095,9.782,0x787875,steel)
  }
  if(!f.far){
    duct(f,-96.635,-54.14,cap,3.195,7.182,1.651)
    for(const q of [-102.902,-102.092])f.box(q,cap,-54.238,.407,.203,29.926,steel)
    f.box(-99.729,cap,-28.018,8.72,.12,.135,steel)
    if(!f.coarse)for(let j=-67.78;j< -40.65;j+=1.278)f.box(-101.816,cap+.204,j,2.02,.024,.057,steel)
  }
}

function tower(f){
  const rect=rectangle(west,top,east,bottom)
  const [s,e,n,w]=walls(f,rect)
  offices(f,w,11,true)
  offices(f,n,2,true)
  offices(f,e,11,false)
  offices(f,s,2,false)
  roof(f,rect,cap,0xadadac)
  for(const side of [n,s,e,w])side.panel(0,side.w,cap-.163,cap+.101,.049,silver)
  if(!f.far){
    f.box(west-.541,cap-.223,(top+bottom)*.5,1.381,.175,bottom-top+.972,zinc,0xb9bebf,true)
    for(let j=0;j<=11;j++){
      const p=top+j*paneWidth
      f.box(west-.651,cap-.411,p,1.411,.242,.063,slate,zinc,true)
    }
  }
  balcony(f)
  rooftop(f)
}

export function science303(f){
  lowWing(f)
  tower(f)
}

// The annexe has three separate lecture-room bays set back below a
// slightly higher central plant strip. Keep their dark re-entrant slots.
export function lectureWing(f){
  studentPlaza(f)
  const a=-87.699,b=-53.458,n=-94.025,s=-66.793
  const z=rectangle(a,n,b,s)
  const [south,east,north,west]=walls(f,z)
  for(const side of [east,north,south,west]){
    side.panel(0,side.w,38.089,57.817,0,0x77564a,22)
    const w=side.w
    for(let j=0;j<3;j++){
      const y=46.061+j*4.011
      if(side===east&&j===0){
        side.pane(.104,w-.204,y,49.424,.034,0x435454,14,1,0,193)
        side.sign(8.549,48.886,.132,3.214,.377,'Science Centre   303')
      }else side.pane(.136,w-.147,y+2.006,y+3.399,.067,0x48565b,Math.round(w/1.925),1,1,69)
      if(!f.coarse){
        side.bar(0,y+3.535,w,y+3.535,.083,.327,0x704d43,.226)
        side.bar(0,y+2.005,w,y+2.005,.141,.113,0xb4aaa0)
      }
    }
    if(!f.coarse){
      side.posts(.143,w-.143,46.015,57.795,Math.max(1,Math.round(w/5.63)),.205,.239,0x997a6b,.328)
      side.panel(0,w,57.694,58.072,.216,0x9b7667,25)
    }
  }
  roof(f,z,57.82,0xa19c94)
  for(let j=0;j<3;j++){
    const x=-86.012+j*10.183
    const a=x+.091,b=x+9.952,c=-92.689,d=-67.82
    const wall=[[a,d],[b,d],[b,c],[a,c]]
    const tops=wall.map(([x,v],i)=>[x,i===0||i===3?58.576:59.911,v])
    f.shell(wall.map(([x,v])=>[x,57.788,v]),tops,0x715550,null,25)
    f.face(0x7c5d57,...tops,27)
    if(!f.coarse){
      f.line(tops[1],tops[2],.094,0x604849)
      f.line(tops[2],tops[3],.132,0x795f59)
      for(const v of [c+.132,d-.127])f.box((b+a)/2,57.904,v,b-a,.13,.269,0x605557)
    }
  }
  f.box(-85.697,57.667,-75.946,3.415,4.82,10.174,0x8a7065,0x8d8987)
  if(!f.far)duct(f,-84.994,-75.62,62.48,1.297,5.114,.354)
  // Narrow stair volumes link the lower lecture podium to the higher
  // chemistry tower without closing the northern service recess.
  const link=rectangle(-91.198,-80.095,-87.565,-67.831)
  for(const side of walls(f,link)){
    side.pane(0,side.w,44.189,62.364,.021,0x52606b,Math.max(2,Math.round(side.w/1.724)),5,1,54)
    if(!f.coarse)for(let k=0;k<5;k++){
      const y=46.293+3.466*k
      side.bar(0,y,side.w,y,.067,.14,steel)
    }
  }
  roof(f,link,62.411,slate)
  const annex=rectangle(-71.271,-66.739,-53.992,-59.787)
  for(const side of walls(f,annex)){
    side.panel(0,side.w,41.457,54.964,0,0x755347,22)
    side.pane(.125,side.w-.179,46,53.933,.075,0x3e5961,Math.round(side.w/1.69),2,1,38)
    if(!f.coarse)side.posts(.125,side.w-.179,46,53.933,Math.round(side.w/1.69),.141,.084,silver)
  }
  roof(f,annex,54.971,zinc)
}
