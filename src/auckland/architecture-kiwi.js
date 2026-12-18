// 411 Queen Street. The compound survey polygon spans the two pitched
// bedroom wings, a link, the taller western range and the low north
// sunroom. LINZ 2024 orthophoto and LiDAR first returns fix those volumes.
// The two public entrance photos on Tripadvisor and KAYAK are references
// for the steel casements, quoined piers, timber pediments and canopy.
// South-facing fenestration and roof equipment are inferred.
import {shade} from '../mesh.js'
import {elevation} from './architecture-elevation.js'
import {field,line} from './architecture-shop-parts.js'
import {kiwi as k} from './architecture-kiwi-plan.js'
import {kiwiDrive} from './architecture-kiwi-drive.js'
import {kiwiPorch} from './architecture-kiwi-porch.js'

const iron=0x485457,steel=0x687274,night=0x22292c,slate=0x666966
const ivory=0xece7d9,mould=0xdcd9c8,wall=0xb6b1a4,stucco=0xc5bead,shadow=0x827e73
const wings=[
  [7.286,16.997,-9.323,25.489,70.446],
  [26.238,36.197,-9.582,25.934,70.537]
]
const eave=68.85
export function kiwiHotel(m,lines){
  return m.id===k.id&&m.r[2]===586&&m.r[3]===135&&lines.length===24
}
function casement(b,x,y,w,h,seed,trim){
  const l=x-w*.5,r=x+w*.5,t=y+h
  if(trim)field(b,l-.168,r+.168,y-.119,t+.129,.022,ivory,'plaster')
  field(b,l-.072,r+.072,y-.062,t+.073,.041,night)
  elevation(b,l,y,r,t,.052,0,seed&1023,0x3a4142,1,1,.651)
  if(b.level===2)return
  // Put the dark paint inside a true masonry reveal. The slimmer steel
  // frames and projecting lower sills catch lateral light from Queen St.
  const ink=seed%5===0?steel:iron
  b.box(x,y-.066,.112,w+.304,.116,.301,trim?ivory:mould,'plaster',.657)
  line(b,x,t-.373,.089,w+.083,.049,ink)
  if(!b.level){
    for(const f of [-1,1]){
      const u=x+f*(w*.5+.084)
      b.box(u,y+h/2,.077,.125,h+.084,.173,trim?ivory:wall,'plaster')
      line(b,u-f*.093,y+h/2,.094,.049,h+.052,ink)
    }
    b.box(x,t+.074,.084,w+.271,.103,.157,trim?ivory:stucco,'plaster')
    line(b,x,y-.128,.124,w+.348,.037,shadow)
  }
  if(w>2){
    for(const a of [-1,1])line(b,x+w*.219*a,y+h*.5,.098,.057,h,ink)
  }else line(b,x,y+h*.5,.096,.044,h,ink)
}
function run(b,l,r,y,w,d,c,mat='paint',z=.064){
  b.box((l+r)*.5,y,z,r-l,w,d,c,mat,.747)
}
function rainhead(b,x,a,h){
  if(b.level===2)return
  b.pipe([x,a,.157],[x,h,.157],.049,mould,'paint',.049,b.level?5:8)
  b.box(x,h-.071,.153,.21,.227,.184,ivory)
  b.box(x,h+.033,.154,.253,.049,.214,shadow)
  if(!b.level)for(let y=a+.94;y<h-.2;y+=1.942){
    b.pipe([x,y-.023,.157],[x,y+.023,.157],.061,shadow,'metal',.061,7)
    b.box(x,y,.061,.026,.027,.114,iron,'metal')
  }
}
function cornice(b,l,r,y){
  run(b,l,r,y,.491,.223,ivory,'plaster')
  if(b.level<2){
    run(b,l,r,y+.227,.142,.337,mould)
    run(b,l,r,y+.339,.064,.351,ivory)
    run(b,l,r,y-.197,.086,.268,ivory)
    run(b,l,r,y-.272,.048,.109,shadow)
  }
}

function rear(b,l,r,i,bottom){
  const w=r-l,link=i===2||i===3||i===4||i===12
  const annex=i>=18&&i<=20,top=link?72.14:annex?62.62:eave
  const count=Math.max(1,Math.round(w/(link?3.847:3.306)))
  field(b,l,r,bottom,top,0,annex?shadow:i%2?wall:stucco,'plaster')
  const side=i===23
  const corner=i===14||i===22||i===23
  if(!annex){
    if(corner)cornice(b,l,r,66.316)
    else run(b,l,r,66.316,.227,.156,mould)
  }
  run(b,l,r,top-.086,.246,.257,ivory)
  let row=0
  for(const [y,h] of [[60.28,1.724],[63.617,1.961],[66.958,1.508],[69.78,1.769]]){
    if(y+h>top)break
    for(let j=0;j<count;j++){
      const x=l+w*(j+.5)/count
      if(w/count<1.6)continue
      const size=Math.min(w/count-1.061,link?1.838:1.967)
      if(annex&&j%2===0)continue
      const pane=link&&i===3&&row===0?x-.117:x
      casement(b,pane,y,size,h,(i+29)*19+j*127+row*79,corner&&y>63&&y<66)
    }
    row++
  }
  if(!annex&&w>5.81){
    rainhead(b,r-.161,bottom,66.119)
    if(side)rainhead(b,l+9.817,bottom,66.118)
  }
  if(!b.level&&side){
    // Basement daylight where the eastern bank descends to the drive.
    for(let n=0;n<5;n++)casement(b,r-2.54-n*3.193,58.262+n*.143,1.459,1.003,331+n,false)
  }
}
function gable(b,l,r,n,back,apex,seed){
  const w=r-l,u=(l+r)*.5
  const ridge=back-w*.477,z=n-.114,m=(l+r)*.5,hip=back+.137
  const lo=eave+.096
  const a=[l-.123,lo,z],c=[r+.123,lo,z],d=[r+.123,lo,hip],f=[l-.123,lo,hip]
  const g=[m,apex,z],h=[m,apex,ridge]
  b.face('roof',slate,f,h,g,a)
  b.face('roof',shade(slate,.896),d,c,g,h)
  b.face('roof',0x686b68,d,h,f)
  // Corrugations run down the pitch, with a raised cap at each hip.
  for(const [a,z] of [[g,h],[f,h],[d,h]])b.line(...a,...z,.139,.152,0x868884,'metal')
  if(b.level!==2){
    for(const side of [-1,1]){
      const x=u+(w*.5+.12)*side
      b.box(x,lo-.089,(z+hip)*.5,.167,.234,hip-z,ivory)
      if(!b.level)for(let v=n+.837;v<ridge-.03;v+=2.657)
        b.line(x,lo+.03,v,u,apex+.037,v,.027,.023,0x838483,'metal')
    }
  }
  // In front of each hip the triangular pediment returns to the
  // cornice, with a louvred opening to the attic.
  b.at(u,0,n,Math.PI,()=>{
    const p=-w*.5,t=w*.5
    field(b,p,t,62.747,lo+.021,0,wall,'plaster')
    b.face('plaster',stucco,[p,lo-.012,.002],[t,lo-.012,.002],[0,apex,.002])
    for(const sign of [-1,1]){
      const end=sign*(t+.139),q=sign*(w*.249)
      casement(b,q,63.486,2.537,2.086,seed+(sign>0?1:2),true)
      casement(b,q,66.989,1.731,1.535,seed+(sign>0?21:22),false)
      b.beam(0,apex+.034,end,lo,.137,.192,.273,ivory)
      if(b.level===2)continue
      b.beam(0,apex-.247,end*.861,lo-.046,.048,.084,.095,mould)
      const x=(t-.196)*sign
      b.box(x,64.718,.119,.427,3.103,.291,ivory,'plaster')
      for(let i=0;i<8;i++)b.box(x,63.32+i*.35,.276,.453,.305,.067,ivory,'plaster',.824)
    }
    cornice(b,p-.071,t+.071,66.264)
    run(b,p-.083,t+.083,lo-.11,.241,.396,ivory)
    for(const [m,y,w,h] of [[0,67.733,.638,1.463],[0,lo+.558,.624,.392]]){
      line(b,m,y,.039,w,h,night)
      if(!b.level)for(let t=y-h*.5+.045;t<y+h*.5;t+=.091)line(b,m,t,.068,w,.028,iron)
    }
  })
}
function bulkhead(b,u,z,a,w,d,h,c){
  b.box(u,a+h*.5,z,w,h,d,c,'plaster',.672)
  b.box(u,a+h,z,w+.153,.143,d+.187,ivory)
  if(b.level)return
  const y=a+h-.471
  const span=Math.min(1.924,w-.388)
  b.box(u,y,z+d*.5,span,.691,.041,iron)
  for(let j=0;j<7;j++)b.box(u,y-.277+j*.091,z+d*.5+.037,span,.036,.068,steel,'metal')
}
function links(b){
  // Taller range and its joint to the lower hotel blocks.
  b.box(-4.249,72.033,5.898,10.455,.324,43.754,0x848585,'roof')
  b.box(-5.216,72.054,28.216,5.838,.309,1.682,0x969695,'roof')
  b.box(3.832,72.044,-3.764,7.184,.313,10.934,0xb3b5b3,'roof')
  b.box(7.262,67.588,-3.847,.172,9.136,10.929,wall,'plaster')
  bulkhead(b,-3.27,7.732,72.017,4.767,4.653,4.217,mould)
  bulkhead(b,-6.181,4.086,72.147,3.612,2.867,.774,wall)
  if(b.level<2){
    for(const x of [-9.336,.279])b.box(x,72.253,5.898,.176,.382,43.689,ivory)
    for(const z of [-15.878,27.661])b.box(-4.467,72.261,z,9.688,.411,.178,ivory)
    for(const z of [-9.068,1.655])b.box(3.904,72.314,z,7.131,.398,.191,ivory)
  }
  b.box(24.072,62.571,11.956,4.591,.206,5.339,0x949793,'roof')
  // Shallow bridge through the two pitched wings and service space.
  const cx=21.596,f=-6.718,y=69.047
  b.box(cx,y-.206,-.529,9.471,.429,12.483,0x92877c,'roof')
  b.at(cx,0,f,Math.PI,()=>{
    field(b,-4.706,4.706,62.83,y,0,wall,'plaster')
    for(const a of [63.504,66.393])for(let i=0;i<4;i++)
      casement(b,-3.438+i*2.292,a,1.553,1.823,232+i+Math.round(a*6),false)
    cornice(b,-4.741,4.741,65.882)
    run(b,-4.742,4.742,68.758,.548,.211,ivory)
  })
  for(const u of [16.966,26.268]){
    const h=u<20?-9.351:-9.618
    b.box(u,65.964,(f+h)*.5,.154,6.059,f-h,wall,'plaster')
  }
  b.box(cx,63.034,-7.924,9.41,.165,2.584,slate,'roof')
  b.box(cx,65.889,-7.983,9.555,.184,2.696,ivory)
  bulkhead(b,19.343,2.512,y-.054,3.646,3.261,4.257,ivory)
  if(!b.level){
    for(const x of [18.21,22.323,24.441])b.box(x,69.143,-.216,.071,.107,11.227,0x736a61,'metal')
  }
}
export function kiwiHotelFace(i){return i<5||i>=12}
export function kiwiHotelMesh(b,lines){
  b.at(k.x,0,k.z,k.yaw,()=>{
    kiwiDrive(b)
    kiwiPorch(b)
    links(b)
    for(const [i,g] of wings.entries())gable(b,...g,137+158*i)
  })
  // Leave Scotia Place and the secondary landing on the original
  // measured alignment. The 1.78 m stair remains terrain-following.
  for(let i=2;i<lines.length;i++){
    if(!kiwiHotelFace(i))continue
    const e=lines[i],bottom=Math.min(57.964,b.ground(e.x,e.z)-.568,b.ground(e.u,e.v)-.568)
    b.at(e.cx,0,e.cz,e.yaw,()=>rear(b,-e.w/2,e.w/2-(i===23?3.299:0),i,bottom))
  }
}
