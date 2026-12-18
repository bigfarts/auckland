import {seating} from './airport-seats.js'
import {timberBench} from './ferry-deck.js'
import {white,steel,zinc,coal,navy,silver,ivory,pine,inside,pane,light} from './ferry-hall.js'

const oak=0xa37752,ash=0xcaa77c,deep=0x29302b
const sun=0xf2cd40,blue=0x1e6291,aqua=0x42afba

function plant(b,full){
  const n=full?14:8
  const pot=(a,c,r,R,col,material=inside)=>b.pipe([0,a,0],[0,c,0],r,col,material,R,n)
  pot(.012,.054,.271,.269,steel)
  pot(.058,.511,.225,.327,0xb5b9ad)
  pot(.486,.577,.327,.331,ivory)
  pot(.579,.588,.294,.294,0x4d4538)
  const green=[0x476334,0x3b5a31,0x567241,0x344f31,0x36552e,0x617641]
  const seed=Math.sin(b.m.elements[12]*.241+b.m.elements[14]*.188)
  for(let i=0;i<(full?3:2);i++){
    const theta=i*2.094+seed
    const x=Math.cos(theta)*.149,z=Math.sin(theta)*.149
    const y=1.034+i*.429+seed*.103
    b.pipe([x*.59,.518,z*.59],[x,y,z],.037,0x765738,inside,.026,6)
    const count=full?23:13
    for(let j=0;j<count;j++){
      const turn=theta+j*2.4,ct=Math.cos(turn),st=Math.sin(turn)
      const reach=.331+.176*Math.sin(j*1.313)-.071*i
      const lift=.573-j*.683/count+.143*Math.cos(j*.42)
      const local=(u,h,d=0)=>[x+ct*u-st*d,y+h,z+st*u+ct*d]
      const start=local(0,-.148)
      const a=local(reach*.615,lift*.517+.084,.038)
      const c=local(reach*.615,lift*.517+.084,-.041)
      const tip=local(reach,lift-.173)
      b.face(inside,green[(i+j)%6],start,a,tip,c)
    }
  }
}

function reader(b,full){
  b.box(0,.461,0,.104,.941,.122,steel,'metal')
  b.box(0,.073,0,.157,.141,.167,zinc,'metal')
  b.box(0,.764,0,.118,.172,.138,blue,inside)
  b.at(0,1.033,0,0,()=>{
    b.box(0,0,0,.191,.324,.151,blue,inside)
    b.box(0,.008,.077,.169,.307,.026,coal,inside)
    b.box(0,.074,.095,.131,.092,.017,0xbbd8c6,light)
    b.box(0,.16,.078,.145,.021,.029,0x81d691,light)
    if(!full)return
    b.box(0,-.069,.097,.119,.132,.019,0x16799b,inside)
    b.label('HOP',0,-.064,.112,.086,.033,white,0x16799b,'backlit')
    b.box(0,-.144,.08,.146,.013,.054,sun,inside)
  },-.39)
}

function kiosk(b,full){
  b.box(0,.861,0,.682,1.709,.51,steel,inside)
  b.box(0,.537,.214,.634,.989,.127,blue,inside)
  b.box(0,1.799,.015,.754,.249,.571,navy,inside)
  b.label('Tickets',0,1.809,.306,.544,.14,white,navy,'backlit')
  b.box(0,.124,0,.574,.214,.535,coal,inside)
  b.box(0,1.408,.241,.534,.485,.061,deep,inside)
  b.box(0,1.408,.274,.47,.388,.019,0xb2cdce,light)
  b.box(0,.781,.294,.343,.161,.059,coal,inside)
  if(!full)return
  b.box(0,.794,.328,.251,.006,.006,silver,'metal')
  b.box(0,1.569,.287,.478,.075,.011,navy,inside)
  b.label('Ferries',-.121,1.571,.297,.176,.046,white,navy,'backlit')
  for(let i=0;i<3;i++)for(const s of [-1,1])
    b.box(s*.109,1.462-i*.081,.287,.209,.069,.013,s===1?blue:0xeaf0e7,inside)
  b.box(0,.989,.307,.572,.021,.149,silver,'metal')
  b.box(.161,1.103,.292,.143,.172,.059,deep,inside)
  b.box(.161,1.146,.325,.099,.042,.017,0xdbde9d,light)
  b.box(-.086,.896,.281,.261,.035,.022,silver,inside)
  b.box(.163,.895,.281,.162,.041,.022,sun,inside)
  b.box(-.107,.48,.288,.224,.025,.02,white,inside)
}

function waste(b,full){
  const ring=(h,y,r,col)=>b.pipe([0,h,0],[0,y,0],r,col,'metal',r,full?14:7)
  ring(.021,.758,.219,steel)
  ring(.643,.706,.223,zinc)
  ring(.767,.812,.23,coal)
  ring(.815,.82,.18,deep)
  if(full)for(let j=0;j<15;j++){
    const t=2*Math.PI*j/15
    b.box(.217*Math.cos(t),.371,.217*Math.sin(t),.014,.495,.014,silver,'metal')
  }
}

function notice(b,full){
  for(const s of [-1,1]){
    b.box(s*.641,.31,0,.047,.649,.065,steel,'metal')
    b.box(s*.641,.047,0,.09,.07,.334,zinc,'metal')
  }
  b.box(0,1.351,0,1.478,1.871,.112,navy,inside)
  for(const sign of [-1,1])b.at(0,0,.061*sign,sign<0?Math.PI:0,()=>{
    b.box(0,1.267,0,1.39,1.563,.029,0xcad4cf,inside)
    b.label(sign<0?'Departures':'Ferry information',0,2.153,.035,1.211,.129,white,navy,'backlit')
    if(!full)return
    for(const side of [-1,1]){
      const x=side*.334
      b.box(x,1.815,.029,.641,.389,.024,side<0?blue:0x357c77,inside)
      b.label(side<0?'Auckland':'Ferries',x,1.847,.047,.528,.091,white,side<0?blue:0x357c77,'backlit')
      for(let j=0;j<12;j++){
        const d=1.539-.0817*j
        b.box(x,d,.029,.603,j%4===0?.059:.035,.018,j%4===0?blue:0x8b9a9c,inside)
      }
    }
  })
}

function desk(b,full){
  b.box(0,.16,-.038,4.833,.292,2.105,coal,inside)
  b.box(0,.66,.485,4.813,.864,1.115,0x647477,inside)
  b.box(0,1.061,.896,4.927,.083,.462,ivory,inside)
  b.box(0,1.376,-.995,4.839,2.491,.136,white,inside)
  b.box(0,2.559,-.079,4.917,.162,2.162,steel,inside)
  b.box(0,2.381,.913,4.933,.426,.185,navy,inside)
  b.label('Tickets and information',0,2.397,1.012,3.721,.248,white,navy,'backlit')
  b.box(0,2.177,.923,4.94,.033,.196,aqua,light)
  for(const s of [-1,1]){
    b.box(s*2.347,1.362,-.125,.184,2.378,1.872,silver,inside)
    const x=s*1.142
    b.box(x,1.612,.779,2.244,1.108,.033,0x8da0a8,pane)
    b.box(x,1.439,.129,.693,.351,.107,deep,inside)
    b.box(x,1.234,.108,.107,.294,.126,zinc,'metal')
    b.box(x,1.559,-.879,1.351,.821,.061,blue,inside)
    b.label('Auckland',x,1.626,-.835,1.071,.214,white,blue,'backlit')
    if(!full)continue
    b.box(x+.743,1.23,.99,.209,.296,.113,coal,inside)
    b.box(x+.743,1.271,1.057,.166,.138,.021,0xb9d0c5,light)
    b.box(x,.819,1.054,.761,.078,.04,aqua,inside)
    for(let i=0;i<12;i++)b.box(x-1.024+i*.186,.633,1.049,.089,.676,.036,0x889497,inside)
  }
  b.box(0,1.666,.76,.137,1.111,.126,silver,'metal')
}

function table(b,full){
  const top=0xd1b59a
  b.pipe([0,.022,0],[0,.741,0],.051,steel,'metal',.047,8)
  b.pipe([0,.033,0],[0,.079,0],.319,steel,'metal',.317,full?16:8)
  b.pipe([0,.741,0],[0,.812,0],.463,top,inside,.457,full?21:9)
  for(const s of [-1,1])b.at(0,0,s*.676,s>0?Math.PI:0,()=>{
    b.box(0,.44,0,.428,.078,.44,ash,inside)
    b.box(0,.77,-.198,.458,.291,.061,ivory,inside)
    for(const side of [-1,1]){
      b.line(side*.197,.037,-.19,side*.168,.891,-.191,.036,.037,oak,inside)
      b.line(side*.218,.031,.199,side*.169,.424,.151,.036,.037,pine,inside)
    }
    if(full){
      b.box(0,.932,-.193,.475,.048,.046,pine,inside)
      b.box(0,.602,-.199,.475,.052,.044,pine,inside)
      for(let i=-3;i<=3;i++)b.box(.047*i,.769,-.161,.015,.267,.019,ash,inside)
    }
  })
  if(!full)return
  b.pipe([.231,.819,0],[.231,.931,0],.032,ivory,inside,.039,9)
  b.box(-.063,.82,.18,.249,.012,.131,0xe4e2d8,inside)
}

function cafe(b,full){
  b.box(0,1.392,-1.363,5.951,2.761,.136,0xd6d4c8,inside)
  b.box(0,2.717,-.574,5.993,.117,1.993,ivory,inside)
  b.box(0,.506,.237,5.877,1.024,.69,0xa67d5d,inside)
  b.box(0,1.074,.241,5.968,.097,.89,0xd8d0b4,inside)
  b.box(0,.091,.623,5.797,.14,.081,steel,inside)
  if(full)for(let j=0;j<59;j++)b.box(-2.84+j*.098,.592,.598,.033,.861,.071,ash,inside)
  b.box(0,1.561,-1.239,4.562,1.87,.14,0x6a6959,inside)
  for(let i=0;i<3;i++){
    const y=1.18+.412*i
    b.box(0,y,-1.068,4.815,.064,.246,ash,inside)
    b.box(0,y+.38,-1.161,4.665,.027,.15,0xffecca,light)
    const bottles=[0x393d26,0x534436,0x386250,0xac8a59,0x356050]
    for(let j=0;j<23;j++){
      const x=(j-11)*.193
      const h=.198+Math.cos(j*11.492+i)*.031
      const tint=bottles[(j+4*i)%5]
      b.box(x,y+h*.5+.031,-1.014,.072,h,.077,tint,inside)
      if(!full)continue
      b.box(x,y+h+.07,-1.014,.031,.078,.032,tint,inside)
      b.box(x,y+.142,-.97,.063,.081,.023,j%2?0xe2cf9f:0xbb9559,inside)
    }
  }
  b.box(0,2.608,.245,2.196,.451,.112,0x253630,inside)
  b.label('Café',0,2.608,.311,1.192,.286,white,0x253630,'backlit')
  for(const x of [-2.032,2.032]){
    b.pipe([x,2.098,-.212],[x,2.698,-.212],.017,coal,'metal',.018,6)
    b.pipe([x,1.968,-.212],[x,2.157,-.212],.166,coal,'metal',.052,10)
    b.pipe([x,1.933,-.212],[x,1.968,-.212],.131,0xffe0ae,light,.131,10)
  }
  for(let j=0;j<6;j++){
    const x=j*.842-2.108
    b.pipe([x,.036,1.071],[x,.699,1.071],.042,steel,'metal',.042,8)
    b.pipe([x,.03,1.071],[x,.081,1.071],.21,zinc,'metal',.178,9)
    b.pipe([x,.677,1.071],[x,.77,1.071],.233,ivory,inside,.237,full?16:8)
    if(!full)continue
    b.box(x,.279,1.104,.373,.043,.039,zinc,'metal')
  }
}

function pole(b,full){
  b.pipe([0,-.073,0],[0,4.517,0],.101,silver,'metal',.071,full?12:8)
  b.pipe([0,.024,0],[0,.123,0],.149,steel,'metal',.135,10)
  for(const side of [-1,1]){
    const h=side===1?4.346:3.836
    b.box(.104*side,h,0,.202,.074,.073,zinc,'metal')
    b.at(.202*side,h,0,0,()=>{
      b.pipe([0,-.072,0],[0,.172,0],.097,coal,'metal',.097,9)
      b.pipe([0,-.089,0],[0,-.064,0],.086,0xffecbe,light,.081,9)
    },0,.592*side)
  }
}

const pieces={tree:plant,validator:reader,bin:waste,desk,kiosk,table,board:notice,cafe,post:pole}
export function furnish(f,list){
  if(f.coarse)return
  const {b}=f
  const trim={full:!b.level,place:(x,y,z,yaw,draw)=>b.at(x,y,z,yaw,draw)}
  for(const q of list){
    const {type,x,z,y,yaw,n}=q
    if(type==='seat')seating(f,trim,x,z,n,yaw,false,y)
    else if(type==='bench')timberBench(b,x,y,z,-yaw)
    else b.at(x,y,z,yaw,()=>pieces[type](b,trim.full))
  }
}
