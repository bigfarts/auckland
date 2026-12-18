import {stations,groundPoint,section,surface} from './station-index.js'
import {beacon,entranceSign} from './station-entrance-details.js'
import {sign} from './station-furniture.js'
import {membrane,glazedLift} from './station-bridge-kit.js'
import {ellerslieHall} from './station-southern.js'

const cream=0xe3ded3,steel=0x777d80,cast=0xa9a79e,navy=0x172a42
const owner=(b,s,u,v=0)=>b.covers(...groundPoint(s,u,v))

// LINZ captures two low rectangles contiguous with the Market Road
// footpath. These are the solid base of the pavement above the bank.
function marketRoad(b,s){
  for(let j=0;j<3;j++){
    const u=79.785,v=14.09+j*6.081
    if(!owner(b,s,u,v))continue
    const y=85.82-j*.068
    b.box(u,y-3.264,v,3.466,6.527,6.09,0x868780,'pierFace',.355)
    b.box(u,y-.161,v,3.684,.327,6.095,cast,'pierFace')
    if(!b.level)for(let i=-1;i<=1;i++){
      b.box(u-1.735,y-2.613,v+i*2.027,.043,4.989,.055,steel,'metal')
    }
  }
}

function kalmiaShops(b,s){
  for(let i=0;i<6;i++){
    const u=-116.188+5.133*i
    if(!owner(b,s,u,17.025))continue
    b.at(u,34.459,17.064+i*.078,-.015,()=>{
      b.box(0,1.398,0,5.143,5.497,6.98,0xd3d0bf,'plaster',.357)
      b.box(0,4.254,.126,5.156,.225,7.459,0x92938f,'metal')
      b.box(0,3.44,3.842,5.144,.89,.923,0x3b6547,'paint')
      if(b.level===2)return
      b.box(0,1.428,3.535,4.998,2.689,.077,0x2e403d,'metal')
      b.box(0,2.924,4.025,5.15,.166,1.267,cream,'metal')
      for(let j=-2;j<=2;j++){
        b.box(j*1.014,1.509,3.617,.068,2.943,.153,steel,'metal')
        if(!b.level){
          b.box(j*1.014,4.339,0,.036,.077,7.387,steel,'metal')
          b.box(j*1.014,1.92,3.614,.725,1.311,.051,0x55655b,'screenGlass')
        }
      }
      b.box(0,2.171,3.646,5.135,.095,.086,steel,'metal')
      b.box(0,.341,3.619,5.141,.552,.114,cast,'pierFace')
      if(i===2||i===4)sign(b,'name','The Fresh Market',0,0,3.432,4.312,4.965,.631)
    })
  }
}

function ellerslie(b,s){
  const h=ellerslieHall
  const p=section(s,-73.658),low=surface(p,.79)
  // Scalloped Structurflex sails over the motorway, with V-braces
  // at the edge girder and overlapping bows above the two flights.
  membrane(b,s,[-89.412,-.632,h],[-89.365,-42.353,37.042],3.689,11,
    {eave:2.62,rise:.679,tilt:-.709})
  membrane(b,s,[-87.739,.935,h],[-72.654,.793,low-.29],3.702,5,
    {eave:2.742,rise:.689,bow:.243,tilt:.427,mount:.032})
  membrane(b,s,[-89.136,1.758,h],[-86.128,13.921,h],3.753,3,{tilt:.638})
  membrane(b,s,[-86.133,13.842,h],[-86.156,20.072,34.617],3.085,2,{tilt:.318})
  if(owner(b,s,-90.332,1.277)){
    b.box(-90.341,h+2.904,1.26,5.443,.219,4.684,cream,'pierFace')
    b.box(-90.341,h+2.876,1.26,5.496,.084,4.739,steel,'metal')
    b.box(-90.341,h+2.781,1.26,2.137,.046,.095,0xffefdb,'stationLight')
    for(const side of [-1,1])b.box(-92.977,h+1.394,1.26+side*2.013,.116,2.798,.13,steel,'metal')
  }
  for(let i=0;i<7;i++){
    const a=-.214-i*6.039,c=a-6.039
    if(!owner(b,s,-89.38,(a+c)*.5))continue
    const deck=v=>h+(v+.687)*.023692
    for(const u of [-90.958,-87.808]){
      b.line(u,deck(a)-.315,a,u,deck(c)-.315,c,.496,.341,steel,'metal')
      if(!b.level)b.line(u,deck(a)-.54,a,u,deck(c)-.54,c,.072,.389,cast,'metal')
    }
  }
  for(const v of [-10.568,-38.518,10.363]){
    const u=v>0?-86.608:-89.391
    if(!owner(b,s,u,v))continue
    const top=h+Math.min(v+.687,0)*.023692-.512
    const base=b.ground(...groundPoint(s,u,v))-.917
    b.box(u,(top+base)*.5,v,2.133,Math.max(.119,top-base),.751,cast,'pierFace',.673)
    b.box(u,top-.029,v,3.652,.422,.942,cast,'pierFace')
  }
  if(owner(b,s,-94.587,1.415)){
    glazedLift(b,-94.587,1.415,32.734,h,Math.PI*.5,{d:2.958})
  }
  if(owner(b,s,-82.862,16.647)){
    glazedLift(b,-82.862,16.647,34.602,h,0,{reverse:true})
    entranceSign(b,s.title,-84.557,37.478,20.984,0,4.766)
    for(const side of [-1,1])b.box(-84.557+side*2.364,35.97,20.98,.134,2.998,.141,steel,'metal')
    beacon(b,-80.557,34.595,20.621,0)
  }
  if(owner(b,s,-73.627,.817)){
    b.at(-73.627,low,.817,Math.PI*.5,()=>{
      b.box(0,2.589,.094,2.747,.373,.082,navy)
      sign(b,'name','↑  Kalmia St    ·    Main Highway',0,0,2.589,.139,2.691,.354)
      for(const side of [-1,1])b.box(side*1.199,2.84,.091,.061,.29,.042,steel,'metal')
    })
  }
  if(owner(b,s,-89.194,-50.492)){
    entranceSign(b,s.title,-89.19,35.956,-50.526,Math.PI,3.162)
    beacon(b,-87.523,33.389,-50.601,Math.PI)
    b.box(-90.789,34.613,-50.526,.144,2.988,.144,steel,'metal')
  }
  kalmiaShops(b,s)
}

export function southernBridges(b){
  for(const [name,build] of [['Remuera',marketRoad],['Ellerslie',ellerslie]]){
    const s=stations.get(name)[0]
    if(Math.hypot(s.x-b.cx,s.z-b.cz)>136+b.size*.711)continue
    b.at(s.x,0,s.z,s.yaw,()=>build(b,s))
  }
}
