// Te Huia. The SRV driving trailer works the north end. Both ends
// use the same knuckle coupler, cocks and hanging air lines.
import {Finish as f,paint,sides,dark,iron,seal,stainless,steel,
  ink,windscreen,decal,roundRect,lerp} from './train-body.js'
import {pilot,yellow} from './train-palette.js'
import {srvNumber,dfbNumber,kiwirail,brakeA,brakeB} from './train-labels.js'
import {operator} from './train-people.js'

const zinc=paint(0x89877d,f.steel,.457,.426)
const oxidised=paint(0x694c3a,f.chassis,.741,.43)
const knuckle=paint(0x704e40,f.chassis,.631,.51)
const cab=paint(0x4a4b48,f.cab,.41,.104)
const vinyl=paint(0x303137,f.paint,.277,.193)
const soot=paint(0x121417,f.chassis,.617,.079)
const safety=paint(0xffac13,f.paint,.309,.082)
const umber=paint(0x9a6c30,f.chassis,.632)
const brass=paint(0xba8b3f,f.steel,.392,.62)
const amber=paint(0xffda92,f.head,.134)
const marker=paint(0xfff6dc,f.marker,.123)
const red=paint(0x9c3023,f.tail,.187)
const horn=paint(0xe7a315,f.paint,.442,.295)
const body=paint(0xf5bf16,f.paint,.367,.122)
const gasket=paint(0x1e1e24,f.rubber,.52)
const zincWhite=paint(0xeceae1,f.steel,.393,.231)
const glassDark=paint(0x25313f,f.paint,.124,.331)
const circlip=paint(0xb6a68c,f.steel,.381,.561)

function curve(a,b,c,d,t){
  return lerp(lerp(lerp(a,b,t),lerp(b,c,t),t),lerp(lerp(b,c,t),lerp(c,d,t),t),t)
}
function plow(b,z,width,height,depth,m){
  const side=(x,y)=>[x*width,y*height+.156,z+depth*(1-y)]
  for(const s of sides){
    const p=[side(0,0),side(s*.769,0),side(s,.683),side(s,1),side(0,1)]
    b.face(p,m)
    if(b.near){
      const q=p.map(([x,y,z])=>[x,y,z-.132])
      b.skin(p,q,m)
      b.face(q,m)
    }
    if(b.close)for(const t of [.136,.568,.727])b.box(s*t*width,.238,z+depth-.012,.018,.06,.021,soot)
  }
}
function coupling(b,z,y,scale=1){
  const p=(x,h,d)=>[x*scale,y+h*scale,z+d*scale]
  b.box(...p(0,0,-.068),.514*scale,.346*scale,.229*scale,pilot)
  b.box(...p(0,0,.065),.392*scale,.26*scale,.153*scale,soot)
  b.box(...p(0,0,.146),.265*scale,.194*scale,.192*scale,oxidised)
  if(!b.near)return
  const section=[[-.171,.092],[-.16,.235],[-.12,.293],[-.037,.314],
    [.018,.265],[.073,.253],[.098,.179],[.135,.169],[.168,.274],
    [.186,.173],[.117,.085]]
  const at=h=>section.map(([x,d])=>p(x,h,d))
  b.skin(at(-.123),at(.123),knuckle)
  b.face(at(.125),iron)
  if(!b.close)return
  b.rod(p(-.137,-.209,.169),p(-.137,.143,.169),.037,iron,8)
  b.box(...p(-.124,-.209,.16),.069,.067,.092,oxidised)
  b.rod(p(-.032,-.114,.298),p(-.032,.102,.298),.029,oxidised,6)
  b.rod(p(.136,.127,.18),p(.136,-.143,.18),.022,iron,7)
  b.wire([p(-.398,.021,.017),p(-.385,.098,.061),p(-.321,.098,.095),
    p(-.256,.078,.073),p(-.219,.032,.04)],.011,brass)
  for(const s of sides)for(const k of sides){
    b.rod(p(.219*s,.146*k,.023),p(.219*s,.146*k,.067),.019,iron,6)
  }
}
// The three labelled pipes terminate in separate fittings. Vary
// lengths slightly so the hoses hang rather than forming a rigid comb.
function hoses(b,z,y,side,engine){
  const centre=engine?.825:.578
  const sign=side
  const spacing=engine?.169:.141
  b.box(sign*centre,y,z,.533,.119,.101,engine?yellow:soot)
  if(!b.close)return
  b.end(z+.058,sign*centre,y+.095,.46,.079,decal,sign===1?brakeB:brakeA)
  for(const i of [-1,0,1]){
    const x=sign*(centre+i*spacing)
    const p=(t,h,d)=>[x+t*sign,y+h,z+d]
    b.rod(p(0,0,.043),p(0,-.044,.093),.044,iron,8)
    b.rod(p(0,-.039,.092),p(0,-.073,.127),.042,soot,6)
    b.rod(p(0,-.072,.122),p(0,-.109,.151),.033,circlip,7)
    const a=p(0,-.106,.145)
    const h=engine?-.689-.026*i:-.402-.024*i
    const c=engine?p(-.194-.063*i,-.486,.264):p(-.043,-.461,.217)
    const d=engine?p(.017*i,h,.101):p(-.354-.061*i,h,.127)
    const path=[]
    for(let j=0;j<=8;j++)path.push(curve(a,p(-.024,-.233,.216),c,d,j/8))
    b.tube(path,path.map(()=>.023),seal,7)
    b.rod(path[7],d,.024,soot,6)
    b.rod(lerp(path[7],d,.452),d,.031,zinc,7)
    b.rod(d,p((d[0]-x)*sign-.018,h-.009,.075),.029,iron,7)
    b.rod(lerp(path[1],a,.636),lerp(path[1],a,.221),.026,steel,7)
  }
}

function bezel(b,x,y,z,r,m){
  const p=v=>[x,y,z+v]
  if(!b.near){
    b.rod(p(-.009),p(.018),r,m,7)
    return
  }
  const n=b.close?14:9
  b.rod(p(-.067),p(-.022),r*1.524,seal,n)
  b.rod(p(-.026),p(-.011),r*1.41,zinc,n)
  b.rod(p(-.011),p(.003),r*1.238,cab,n)
  b.rod(p(.004),p(.014),r,m,n,r*.873)
}
function frontWindow(b,x,y,w,h,r,end,paint){
  const n=b.close?4:2
  const rim=roundRect(x,y,w,h,r,n)
  const points=roundRect(x,y,w-.049,h-.049,Math.max(.01,r-.0245),n)
  const outline=rim.map(([u,v])=>[x+Math.sign(u-x)*w*.5,y+Math.sign(v-y)*h*.5,end])
  const outer=rim.map(([u,v])=>[u,v,end+.02])
  const glass=points.map(([u,v])=>[u,v,end+.008])
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length
    if(outline[i][0]===outline[j][0]&&outline[i][1]===outline[j][1])b.face([outer[i],outer[j],outline[j]],paint)
    else b.face([outer[i],outer[j],outline[j],outline[i]],paint)
  }
  b.skin(outer,glass,seal)
  b.face(glass,b.near?windscreen:glassDark)
}
function wiper(b,x,y,z,width,direction){
  const p=(t,h,d)=>[x+t*direction,y+h,z+d]
  b.rod(p(0,0,.003),p(0,0,.043),.023,iron)
  b.rod(p(0,0,.041),p(width*.846,.311,.042),.012,seal)
  b.rod(p(width*.238,.093,.041),p(width,.366,.041),.012,seal)
  if(!b.close)return
  b.rod(p(.053,0,.032),p(width+.061,.359,.035),.006,ink,5)
  b.rod(p(width-.024,.362,.041),p(width+.072,.362,.036),.008,vinyl,5)
  b.rod(p(width+.017,.169,.031),p(width+.022,.568,.031),.008,ink,5)
}
export function drivingCab(b,end,r){
  // The rounded fibreglass nose has a grey skirt below the two
  // recessed marker assemblies, and a narrower plow behind the coupler.
  const arc=(y,w,depth)=>{
    const row=[]
    for(let i=-5;i<=5;i++){
      const t=i/5
      row.push([t*w,y,end+depth-.116*(t*t)**2])
    }
    return row
  }
  const rows=[[.769,1.133,-.09],[.817,1.194,-.029],[.887,1.24,.017],[1.036,r,.043],
    [1.19,r,.046],[1.514,r,.038],[1.639,r,.034],[1.725,r,.014]]
  let prev
  for(let i=0;i<rows.length;i++){
    const next=arc(...rows[i])
    if(prev)b.skin(prev,next,i<=3?vinyl:safety,false)
    prev=next
  }
  plow(b,end-.328,1.208,.747,.113,pilot)
  coupling(b,end-.081,.688,.896)
  if(b.near)hoses(b,end-.075,.624,-1,false)
  b.box(0,2.097,end-1.858,2.493,2.248,.077,cab)
  if(b.near){
    b.box(-.644,2.197,end-1.331,.471,.726,.139,cab)
    b.box(0,1.492,end-.43,2.319,.796,.758,vinyl)
    b.box(-.629,1.952,end-.518,.671,.215,.411,cab)
    if(b.close){
      b.box(.163,1.98,end-.388,.419,.17,.284,steel)
      b.box(.352,2.157,end-.558,.299,.16,.178,vinyl)
      b.end(end-.464,.352,2.157,.24,.12,glassDark)
      for(const x of [-.849,-.294])b.rod([x,1.863,end-.375],[x,2.075,end-.504],.021,ink)
    }
    operator(b,-.623,1.697,end-1.134)
  }
  b.end(end-.031,0,3.178,2.531,.185,vinyl)
  b.end(end-.03,0,1.741,2.535,.103,gasket)
  frontWindow(b,0,2.445,1.027,1.318,.041,end-.015,vinyl)
  b.end(end+.056,0,1.406,1.995,.165,vinyl)
  for(const s of sides){
    const u=s*1.179
    b.end(end-.034,s*.567,2.434,.118,1.351,vinyl)
    b.end(end-.036,s*1.147,2.438,.122,1.363,vinyl)
    b.end(end-.046,s*1.234,2.422,.104,1.637,safety)
    b.end(end-.038,s*.856,2.902,.505,.43,gasket)
    frontWindow(b,s*.857,2.239,.488,.899,.036,end-.037,gasket)
    b.end(end-.004,s*.845,2.936,.493,.29,vinyl)
    b.end(end+.013,s*.822,2.938,.224,.237,zinc)
    b.face([[s*.64,1.036,end+.057],[s*1.112,1.036,end+.02],[u,1.273,end+.016],
      [s*1.11,1.209,end+.031],[s*.667,1.209,end+.059],[s*.516,1.036,end+.066]],vinyl)
    bezel(b,s*.818,2.938,end+.066,.069,amber)
    bezel(b,s*1.017,2.931,end+.069,.046,red)
    bezel(b,s*.788,1.087,end+.088,.06,marker)
    bezel(b,s*1.026,1.118,end+.071,.044,zincWhite)
    b.face([[0,3.301,end-.036],[s*.927,3.301,end-.036],[s*1.086,3.282,end-.036],
      [s*1.187,3.21,end-.034],[s*1.244,3.094,end-.045],
      [r*s,3.136,end-.054],[r*s,3.277,end],[0,3.54,end]],safety)
    b.face([[s*.89,3.271,end+.018],[s*1.15,3.271,end+.018],[s*1.213,3.109,end+.021]],safety)
    b.face([[s*.508,1.704,end+.014],[s*1.271,1.704,end-.055],[s*1.271,1.836,end-.055]],safety)
    b.face([[s*1.28,.698,end-.119],[s*1.28,1.743,end-.092],[s*1.28,1.741,end],
      [s*1.28,.698,end]],safety)
    if(!b.near)continue
    b.face([[s*.988,1.488,end+.057],[s*1.146,1.486,end+.057],[s*.988,1.325,end+.057]],vinyl)
    b.wire([[s*.891,3.252,end-.012],[s*1.024,3.223,end-.017],[s*1.13,3.196,end-.022],
      [s*1.192,3.061,end-.027],[s*1.202,1.785,end-.027]],.031,gasket)
    b.rod([s*.554,1.763,end+.007],[s*.554,3.173,end+.007],.024,gasket)
    wiper(b,s*.975,1.726,end-.007,.204,-s)
    if(!b.close)continue
    for(const k of [0,1,2]){
      b.box(s*1.262,.398+k*.236,end-1.737,.167,.041,.42,iron)
      b.box(s*1.337,.408+k*.236,end-1.737,.016,.032,.422,safety)
    }
    b.wire([[s*1.251,1.101,end-1.94],[s*1.29,1.126,end-1.892],[s*1.292,3.024,end-1.892],
      [s*1.247,3.096,end-1.94]],.013,stainless)
  }
  b.end(end+.061,-.811,1.59,.534,.127,decal,srvNumber)
  bezel(b,0,1.138,end+.063,.042,zincWhite)
  if(!b.near)return
  wiper(b,.077,1.745,end+.012,.361,-1)
  b.rod([-.596,1.752,end+.03],[.596,1.752,end+.03],.016,gasket)
  b.rod([-.596,3.119,end+.037],[.596,3.119,end+.037],.016,gasket)
  b.end(end+.023,0,3.227,1.833,.112,gasket)
  for(const y of [1.371,1.435])b.rod([-.957,y,end+.063],[.957,y,end+.063],.009,zinc,5)
}

export function dieselCab(b){
  // DFB 7335. The small front bonnet has a curved lid and lifting
  // points, with the paired red markers one above the other at left.
  b.box(0,1.945,6.851,1.812,1.286,1.709,yellow)
  b.box(0,1.018,7.638,2.611,.763,.418,yellow)
  b.box(0,.577,7.444,2.172,.334,.562,body)
  b.box(0,.223,7.594,2.33,.104,.613,yellow)
  b.box(0,.388,7.354,2.196,.25,.175,umber)
  b.box(0,.639,-7.796,1.957,.524,.316,pilot)
  b.box(0,.816,7.734,.536,.632,.389,yellow)
  b.box(0,.966,7.863,.562,.069,.179,body)
  b.box(0,3.649,6.124,.334,.483,.293,body)
  b.box(0,1.339,7.853,2.511,.096,.079,body)
  b.end(7.85,0,1.175,.635,.121,decal,dfbNumber)
  // Curved upper corners and radiused windscreen reveals.
  b.end(6.094,0,2.727,1.264,.192,yellow)
  b.end(6.094,0,3.377,1.264,.072,yellow)
  frontWindow(b,0,3.079,1.121,.524,.023,6.117,yellow)
  b.box(0,2.592,6.857,1.833,.28,1.721,yellow)
  b.box(0,2.729,6.817,1.623,.111,1.589,yellow)
  b.rod([-.826,2.713,7.589],[.826,2.713,7.589],.109,yellow,10)
  b.box(0,2.768,5.638,1.188,.112,.389,vinyl)
  b.box(0,2.409,7.722,1.162,.224,.017,zincWhite)
  b.box(0,2.409,7.734,1.12,.199,.014,oxidised)
  b.end(7.745,0,2.409,1.048,.178,decal,kiwirail)
  coupling(b,7.907,.752,1.188)
  if(b.near){
    b.box(0,3.017,3.372,2.644,.76,.157,cab)
    b.box(-.33,3.013,4.831,.489,.774,.156,cab)
    operator(b,-.33,2.392,5.072)
  }
  for(const y of [3.567,3.764])bezel(b,0,y,6.338,.077,amber)
  for(const y of [1.867,2.069])bezel(b,-.562,y,7.774,.048,red)
  for(const s of sides){
    const r=1.294*s
    b.box(s*.412,3.658,6.108,.556,.359,.174,yellow)
    b.rod([s*.824,2.681,6.111],[s*.824,2.681,7.641],.098,yellow,10)
    b.end(6.095,s*.62,3.034,.136,.751,yellow)
    b.end(6.095,s*1.241,3.034,.196,.751,yellow)
    b.end(6.095,s*.914,3.411,.56,.071,yellow)
    b.end(6.095,s*.914,2.661,.511,.191,yellow)
    frontWindow(b,s*.914,3.051,.461,.646,.093,6.114,yellow)
    b.box(s*1.08,1.724,7.723,.314,.329,.14,yellow)
    bezel(b,s*1.077,1.731,7.84,.091,marker)
    b.box(s*1.226,.812,7.693,.19,.604,.344,yellow)
    if(!b.near)continue
    b.rod([s*.822,2.593,7.724],[s*.822,2.627,7.741],.038,yellow)
    b.rod([s*.107,3.334,6.142],[s*.132,2.849,6.162],.009,seal,5)
    b.rod([s*.148,3.412,6.177],[s*.124,3.069,6.171],.01,seal,5)
    b.rod([s*.922,3.377,6.158],[s*1.131,3.125,6.153],.009,seal,5)
    b.wire([[s*.693,2.459,7.748],[s*1.175,2.459,7.748],[s*1.266,2.433,7.748],
      [r,2.374,7.748],[r,1.187,7.746],[r,1.11,7.839],[s*1.181,1.095,7.884]],.014,zincWhite,6)
    for(const y of [1.639,2.458]){
      b.box(s*.729,y,7.73,.126,.056,.039,yellow)
      if(b.close)b.rod([s*.718,y,7.742],[s*.718,y,7.776],.017,body)
    }
    b.rod([s*.646,1.638,7.73],[s*1.152,1.638,7.733],.011,body)
    b.box(s*1.184,1.33,7.873,.142,.068,.094,zinc)
    b.rod([0,1.366,7.91],[s*1.04,1.366,7.91],.017,zincWhite)
    hoses(b,7.863,1.024,s,true)
    if(!b.close)continue
    b.rod([s*.911,1.589,7.672],[s*.911,2.625,7.672],.013,umber,5)
    for(let i=0;i<4;i++)b.box(s*.908,1.941+i*.053,7.552,.03,.017,.164,body)
    for(const x of [.351,.915,1.175]){
      for(const y of [.809,1.249])b.rod([x*s,y,7.824],[x*s,y,7.867],.018,body)
    }
    b.rod([s*.329,2.741,7.484],[s*.329,2.796,7.484],.038,zinc)
  }
  if(!b.near)return
  for(let i=0;i<2;i++){
    const x=-.91-.164*i,y=3.606+.041*i,z=6.144-.144*i
    b.rod([x,y,5.774],[x,y,z],.026,horn,7)
    b.rod([x,y,z],[x,y,z+.24],.023,body,9,.098)
    b.rod([x,y,z+.24],[x,y,z+.253],.089,umber,9,.092)
    b.rod([x,y,z+.252],[x,y,z+.255],.054,iron,9)
  }
  b.rod([-.574,1.648,7.725],[-.574,1.648,7.762],.088,yellow,10)
  b.rod([-.304,.311,7.671],[0,.52,7.721],.095,body)
  b.rod([.304,.311,7.671],[0,.52,7.721],.095,body)
}
