import {groundAt} from './streetscape-height.js'
import {parkingMeter} from './streetscape-meter.js'
import {seat,receptacle,relativeGround,plinth} from './streetscape-seat.js'
import {bicycleParking} from './streetscape-cycles.js'
import {fittedFurniture} from './streetscape-fittings.js'
import {hash,clamp} from './world.js'
import {busStop} from './streetscape-stops.js'
import {services} from './streetscape-services.js'
import {panel} from './streetscape-signs.js'
import {shelterLights} from './night-lamps-strips.js'

const iron=0x383f40,steel=0xa1a6a5,charcoal=0x2c3331
const red=0xc72a2d,ivory=0xe9e6db,pine=0x927154
const lead=0x555d5e

function shelter(b,face,compact=false){
  // The smaller return keeps the through footpath open on narrow berms.
  const side=1.677,top=2.477
  const rear=compact?-.332:-.624,front=compact?.247:.536
  const length=front-rear
  const depth=compact?.977:1.666
  for(const x of [-side,0,side]){
    b.box(x,top*.5-.131,rear,.081,top+.303,.107,iron,'metal')
    const pad=plinth(b,x,rear,.179,.189)
    b.box(x,pad+.112,rear,.145,.236,.155,charcoal,'metal')
    b.box(x,top-.073,0,.081,.144,depth-.106,iron,'metal')
    if(!b.level)b.line(x,top-.468,rear+.03,x,top-.071,.092,.061,.051,lead,'metal')
  }
  b.box(0,top+.042,.011,3.612,.11,depth,0x636e70,'metal')
  b.box(0,top+.116,-.011,3.53,.063,depth-.071,0xabb1ac,'metal')
  b.box(0,top-.053,depth*.5,3.622,.132,.072,iron,'metal')
  b.box(0,top-.036,-depth*.5,3.622,.171,.067,iron,'metal')
  for(const x of [-side,side]){
    plinth(b,x,front,.128,.128)
    b.box(x,1.126,front,.049,2.624,.044,iron,'metal')
    b.box(x,.265,(front+rear)*.5,.049,.052,length,lead,'metal')
    b.face('screenGlass',0xffffff,[x,.291,rear],[x,.291,front],[x,top-.106,front],[x,top-.106,rear])
    b.face('screenGlass',0xffffff,[x,.244,rear],[0,.244,rear],[0,top-.107,rear],[x,top-.107,rear])
    b.hit(x,(front+rear)*.5,.088,length)
    if(!b.level){
      for(let j=0;j<13;j++){
        b.box(x,1.153,rear+length*(j+1)/14,.009,.031,.036,ivory)
        b.box((j+.5)*x/13,1.153,rear,.048,.031,.009,ivory)
      }
      b.box(x,1.235,(rear+front)*.5,.009,.021,length,0xe2b927)
      b.box(x*.5,1.235,rear,side,.021,.009,0xe2b927)
    }
  }
  b.box(0,.244,rear,3.375,.054,.053,lead,'metal')
  b.box(0,top-.119,rear,3.375,.061,.06,lead,'metal')
  b.at(-.488,0,rear+.331,0,()=>seat(b,1.946,false))
  b.hit(-.488,rear+.331,1.944,.494)
  shelterLights(b,top,depth)
  if(!b.level){
    if(face){
      b.box(.961,1.4,rear+.039,.581,1.134,.096,lead,'metal')
      panel(b,face,.961,1.404,rear+.109,.512,1.058)
    }
  }
  b.hit(0,rear,3.43,.121)
}

function routeStrip(w,q){
  const {service:s}=q
  if(!w.transport||!s?.next)return
  const route=s.routes.split(' ')[s.first],target=s.target.split('|')[s.first]
  if(!route||!target)return
  const area=w.transport.stops(q.x,q.z,2690)
  const names=[q.name]
  let code=s.next
  while(code&&names.length<6){
    const next=area.find(a=>a.code===code)
    if(!next||names.includes(next.name))break
    names.push(next.name)
    const successor=services(code)
    if(!successor||successor.routes.split(' ')[successor.first]!==route||
      successor.target.split('|')[successor.first]!==target)break
    code=successor.next
  }
  return {route,target,names}
}

function stop(b,p){
  const q=busStop(b,p)
  if(!q)return
  const {x,z,nx,nz,tx,tz,ref,name,road,service,slim}=q
  const height=groundAt(b,x,z)+.132
  const towardRoad=Math.atan2(-nx,-nz)
  const incoming=Math.atan2(-tx,-tz)
  const hand=Math.sign(-nx*tz+nz*tx)||-1
  const bay=/^Stop ([A-Z]) (.+)$/.exec(name)
  const street=(bay?.[2]||road.name).replace(/ Road$/,' Rd').replace(/ Street$/,' St')
  const extra={street,name,slim:slim&&q.cap>3.048,bay:bay?.[1],school:q.school,routes:service?.routes,target:service?.target}
  const flag={type:'flag',msg:ref,extra}
  const caseFace={...flag,type:'timetable',strip:b.level?null:routeStrip(b.region,q)}
  if(q.plinth){
    b.at(x,height,z,incoming,()=>{
      b.box(0,1.01,0,.423,2.313,.197,0x263843,'metal')
      b.box(0,.057,0,.462,.122,.229,iron,'metal')
      b.box(0,2.183,0,.462,.041,.224,steel,'metal')
      for(const s of [-1,1])b.at(0,0,0,s<0?Math.PI:0,()=>{
        panel(b,flag,0,1.877,.113,.394,.527)
        if(!b.level)panel(b,caseFace,0,1.049,.113,.368,1.04)
        b.box(0,.347,.105,.384,.041,.019,0xd59b17)
      })
      b.hit(0,0,.452,.224)
    })
    b.at(x,height,z,towardRoad,()=>{
      panel(b,{type:'bus',extra:hand},0,1.895,.239,.3,.44)
      b.box(0,1.895,.211,.294,.432,.031,lead,'metal')
    })
    return
  }
  const disk=bay&&!extra.slim&&q.cap>3.44
  const rail=Math.min(3.108,q.cap-.042)
  b.at(x,height,z,incoming,()=>{
    const pole=0xe2e4de
    const h=Math.min(.609,rail-2.137)
    const w=slim?.300:Math.min(.479,h*1.163)
    const a=hand*q.side*(w*.5+.047)
    const top=disk?3.408:rail+.011
    b.pipe([0,-.231,0],[0,top,0],.0303,pole,'paint',.0303,b.level?6:10)
    b.pipe([0,top-.017,0],[0,top+.031,0],.037,steel,'metal',.032,8)
    b.pipe([0,-.026,0],[0,.135,0],.039,steel,'metal',.037,7)
    panel(b,flag,a,rail-h*.5,slim?.062:.011,w,h,true)
    if(disk)panel(b,{type:'bay',msg:bay[1]},0,3.304,.067,.282,.282,true)
    b.hit(0,0,.097,.097)
    if(!b.level){
      for(const y of [rail-h+.021,rail-.025]){
        b.pipe([0,y-.015,0],[0,y+.015,0],.038,steel,'metal',.038,8)
        b.box(.5*a,y,-.018,Math.abs(a)+.08,.024,.027,steel,'metal')
      }
      b.box(0,1.467,0,.257,.694,.147,0x243242,'metal')
      b.box(0,1.467,.012,.234,.671,.136,0xb6babb,'metal')
      panel(b,caseFace,0,1.467,.096,.219,.645)
      if(!slim)b.at(0,0,0,Math.PI,()=>panel(b,caseFace,0,1.467,.086,.219,.645))
    }
  })
  b.at(x,height,z,towardRoad,()=>{
    // Mount the restriction across the flag, facing traffic. Its single
    // arrow points back along the marked bay towards arriving buses.
    panel(b,{type:'bus',extra:hand},(slim?.233:.177)*hand,rail-.252,.063,.300,.440)
    for(const y of [rail-.389,rail-.117])
      b.box(.085*hand,y,.032,.197,.026,.034,steel,'metal')
  })
  if(!q.shelter)return
  const h=groundAt(b,q.centreX,q.centreZ)+.132
  b.at(q.centreX,h,q.centreZ,towardRoad,()=>shelter(b,caseFace,q.compact))
}

function postBox(b){
  plinth(b,0,0,.472,.409)
  b.box(0,.262,0,.352,.665,.317,iron,'metal')
  b.box(0,.942,0,.602,.862,.472,red,'paint',.667)
  b.box(0,1.368,0,.623,.084,.495,0xb5272d)
  b.box(0,1.119,.24,.477,.058,.018,0x241c22)
  b.box(0,1.168,.274,.51,.026,.083,0x9b252d,'metal')
  b.label('POST',0,1.282,.248,.314,.105,ivory,red,'shop')
  b.box(0,.858,.24,.349,.241,.009,ivory)
  for(let j=0;j<5;j++)b.box(0,.797+.027*j,.246,.221-j*.016,.01,.004,lead)
  b.hit(0,0,.6,.48)
}

function kiosk(b){
  for(const side of [-1,1]){
    plinth(b,.465*side,-.308,.115,.142)
    b.box(.465*side,1.095,-.308,.057,2.341,.053,lead,'metal')
    const x=.465*side
    b.face('screenGlass',0xffffff,[x,.279,-.293],[x,.279,.378],[x,2.114,.378],[x,2.114,-.293])
    b.box(x,1.207,.381,.033,1.88,.029,steel,'metal')
  }
  b.box(0,2.205,.047,1.023,.183,.789,0x11768e)
  b.label('Phone',0,2.205,.445,.57,.136,ivory,0x11768e,'shop')
  b.box(0,1.089,-.296,.9,1.972,.062,lead,'metal')
  b.box(0,1.351,-.174,.528,.707,.197,steel,'metal')
  b.box(.061,1.544,-.062,.259,.102,.037,0x1c2221)
  b.box(-.129,1.351,-.041,.079,.366,.071,0x28272d)
  for(let j=0;j<12;j++)b.box(.063+(j%3-1)*.051,1.418-.056*Math.floor(j/3),-.064,.039,.034,.019,iron)
  b.hit(0,0,.968,.689)
}

function cabinet(b,ev,key){
  const col=ev?ivory:key%2?0x596c61:0x858980
  const h=ev?1.58:.928+.163*(key%3)
  const w=ev?.421:.864
  const base=plinth(b,0,0,w+.056,.445)
  b.box(0,(.202+base)*.5,0,w+.032,.214-base,.423,iron,'metal')
  b.box(0,.137+h*.5,0,w,h,.392,col,'paint',.684)
  b.box(0,.141+h,0,w+.044,.042,.426,col,'metal')
  if(ev){
    b.box(0,1.366,.2,.311,.277,.024,iron)
    b.box(0,1.396,.216,.201,.121,.013,0x678994)
    b.box(0,.831,.207,.135,.137,.041,lead,'metal')
    b.box(0,1.674,.207,w,.097,.032,0x207b5b)
  }else{
    b.box(0,.15+h*.5,.202,.009,h-.031,.013,lead,'metal')
    b.box(.037,.15+h*.5,.212,.022,.141,.03,iron,'metal')
    b.box(-w*.27,h-.191,.201,.116,.056,.007,ivory)
    for(let j=0;j<5;j++)b.box(w*.264,.267+j*.026,.202,w*.283,.009,.016,iron,'metal')
  }
  b.hit(0,0,w,.421)
}

function tap(b){
  plinth(b,0,0,.383,.381)
  b.pipe([0,-.123,0],[0,.963,0],.084,steel,'metal',.079,10)
  b.pipe([0,.918,0],[0,.986,0],.089,steel,'metal',.226,14)
  b.pipe([0,.991,0],[0,.998,0],.206,lead,'metal',.197,14)
  b.pipe([0,.979,-.118],[0,1.098,-.118],.047,steel,'metal',.026,7)
  b.hit(0,0,.168,.168)
}

function bollard(b,key,h){
  const timber=key%3===0
  const col=timber?pine:key%4?lead:0xd6b033
  if(timber)b.box(0,h*.46,0,.129,h*1.23,.129,col,'paint',.527)
  else{
    b.pipe([0,-.129,0],[0,h,0],.072,col,'metal',.068,9)
    b.pipe([0,h-.007,0],[0,h+.043,0],.072,col,'metal',.029,9)
  }
  if(timber)b.box(0,h-.109,0,.135,.068,.135,ivory)
  else b.pipe([0,h-.149,0],[0,h-.075,0],.076,ivory,'paint',.076,9,false)
  b.hit(0,0,.144,.144)
}

function hydrant(b){
  // A recessed lid sits on the actual grade. Project the rim and ribs
  // together so the small yellow mark cannot float off a steep berm.
  const lid=(x,z,w,d,h,col)=>{
    const corner=(a,c)=>{
      const u=x+w*a*.5,v=z+d*c*.5
      return [u,relativeGround(b,u,v)+h,v]
    }
    b.face('metal',col,corner(-1,1),corner(1,1),corner(1,-1),corner(-1,-1))
  }
  lid(0,0,.425,.338,.008,0x776941)
  lid(0,0,.397,.317,.011,0x3b3e35)
  lid(0,0,.366,.288,.014,0xe6b839)
  lid(-.018,.003,.273,.221,.018,0xce9227)
  for(let j=-3;j<=3;j++)lid(-.018,j*.031,.261,.014,.022,0xf0bd3c)
  lid(.143,0,.023,.082,.022,0x594832)
  lid(.143,0,.017,.061,.025,iron)
}

function fitting(b,q){
  const {x,y,z,p,yaw,choice}=q,{k,h}=p
  const key=hash(p.x,p.z,417)
  b.at(x,y,z,yaw,()=>{
    if(k===22)seat(b)
    if(k===23||k===32)receptacle(b,key,k===32)
    if(k===24)postBox(b)
    if(k===25)kiosk(b)
    if(k===26)tap(b)
    if(k===27)shelter(b,'')
    if(k===29)bicycleParking(b,key,choice)
    if(k===34||k===45)cabinet(b,k===34,key)
    if(k===20)bollard(b,key,clamp(h||.932,.475,1.28))
    if(k===55)hydrant(b)
    if(k===56)parkingMeter(b,p.area,key)
    if(k===40){
      plinth(b,0,0,.172,.172)
      b.pipe([0,-.146,0],[0,h||6.43,0],.057,ivory,'metal',.041,8)
    }
  })
}

export function furniture(b,all){
  if(b.level===2)return
  for(const p of all.points)if(p.k===3&&b.covers(p.x,p.z))stop(b,p)
  all.fittings=fittedFurniture(b,all)
  for(const q of all.fittings)if(b.covers(q.p.x,q.p.z))fitting(b,q)
}
