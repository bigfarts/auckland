// Te Huia equipment. The DLP and SRV share air lines and a knuckle.
import {Finish as f,Animation as move,paint,sides,dark,iron,seal,stainless,steel,
  ink,windscreen,decal,roundRect,lerp} from './train-body.js'
import {pilot,yellow} from './train-palette.js'
import {srvNumber,dlpSigns,engineNo,brakeA,brakeB} from './train-labels.js'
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
const body=paint(0xf5ad0e,f.paint,.367,.122)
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

// KiwiRail DLP, built from the end elevation and the Puhinui stop.
// Both cabs have pitched brows, five-sided screens and an angled
// lower nose. Positive Z is always the leading end of the instance.
const dullLamp=paint(0x675e53,f.paint,.176,.235)
const cover=paint(0x5a5652,f.steel,.459,.333)
const grille=paint(0x44352b,f.vent,.396,.173)
const light=paint(0xffdf9a,f.light,.135)
const reflector=paint(0xebe7d7,f.paint,.42)
const plug=paint(0x9a3123,f.paint,.421)
function dlpScreen(b,s,leading){
  const p=([x,y],d=0)=>[s*x,y,8.813-.043*x-.054*(y-2.25)+d]
  const row=(list,d=0)=>list.map(v=>p(v,d))
  const outline=row([[0,2.248],[1.166,2.277],[1.391,2.316],[1.391,3.081],
    [.851,3.542],[.144,3.542],[0,3.542]])
  const rubber=row([[0,2.308],[1.199,2.378],[1.294,2.447],[1.294,3.012],
    [.792,3.418],[.176,3.418],[0,3.418]],.008)
  const inset=row([[.086,2.369],[1.162,2.434],[1.207,2.474],[1.207,2.983],
    [.745,3.357],[.187,3.357],[.086,3.327]],.018)
  const glass=row([[.155,2.451],[1.121,2.497],[1.149,2.528],[1.149,2.956],
    [.711,3.287],[.204,3.287],[.155,3.267]],.001)
  b.skin(outline,rubber,body)
  b.skin(rubber,inset,gasket)
  b.skin(inset,glass,vinyl)
  b.face(glass,b.near?windscreen:glassDark)
  // Close the lower crease and both narrow returns around the jambs.
  const c=[0,1.542,8.813],a=[s*1.391,1.542,8.753]
  const edge=y=>[s*1.391,y,8.7025]
  b.face([c,a,outline[2],outline[1],outline[0]],body)
  b.face([c,[0,1.542,8.644],edge(1.542),a],body)
  b.face([edge(1.542),a,outline[2],outline[3],edge(3.079)],body)
  if(!b.near)return
  b.wire([...inset,inset[0]],.012,vinyl)
  const w=(x,y,h=.061)=>p([x,y],h)
  const pin=w(.216,2.413,.029),tip=w(.656,2.563,.047)
  b.rod(pin,w(.216,2.413,.081),.036,gasket,7)
  if(leading)b.motion=move.dieselWiper
  b.rod(w(.216,2.413,.079),tip,.014,vinyl)
  b.rod(w(.229,2.427,.068),w(.697,2.57,.051),.008,steel,5)
  b.rod(w(.368,2.565,.052),w(1.049,2.576,.052),.014,ink,6)
  if(b.close)b.rod(w(.382,2.576,.042),w(1.022,2.588,.042),.008,vinyl,5)
  b.motion=move.fixed
  if(!b.close)return
  b.wire([w(.17,3.294,.028),w(.711,3.312,.028),w(1.158,2.948,.028)],.009,iron)
}
function dlpCab(b,leading){
  // Beneath the windscreen a shallow central crease continues right
  // down to the headstock. Leave the cab interior visible from the side.
  b.box(0,1.913,7.786,2.782,.742,1.833,body)
  b.box(0,1.31,8.51,2.786,.468,.459,body)
  b.box(0,.899,8.536,2.566,.548,.418,body)
  b.box(0,.735,8.783,.552,.682,.289,body)
  b.box(0,.94,8.836,.676,.094,.177,body)
  b.box(0,1.228,8.773,2.402,.125,.161,safety)
  b.box(0,1.497,8.743,2.628,.073,.079,umber)
  b.box(0,3.494,8.607,1.534,.117,.166,safety)
  const roof=z=>[[-1.39,3.079,z],[-.838,3.667,z],[-.707,3.727,z],
    [.707,3.727,z],[.838,3.667,z],[1.39,3.079,z]]
  const rear=roof(6.866),front=roof(8.647)
  b.skin(front,rear,cover,false)
  b.face(rear,body)
  b.box(0,2.279,6.921,2.782,1.602,.107,body)
  b.box(0,2.718,6.986,2.608,1.345,.044,cab)
  plow(b,8.638,1.327,.932,.19,body)
  coupling(b,8.919,.746,1.084)
  b.end(8.823,0,2.065,.674,.294,decal,dlpSigns.badge)
  b.end(8.822,0,1.733,.643,.253,decal,engineNo)
  b.box(0,3.567,8.694,.541,.271,.155,safety)
  b.box(0,3.572,8.757,.478,.236,.029,umber)
  for(const s of sides){
    dlpScreen(b,s,leading)
    const x=s*1.391
    b.face([[0,3.43,8.759],[s*.735,3.43,8.718],[s*.822,3.577,8.69],
      [s*.702,3.719,8.662],[0,3.719,8.668]],body)
    const e= s===1?5:0,q=s===1?4:1
    b.face([front[e],front[q],[s*.806,3.54,8.726],[s*1.391,3.081,8.708]],safety)
    b.face([front[q],front[q-s],[s*.697,3.719,8.671],[s*.806,3.54,8.726]],yellow)
    b.side(x,2.6815,7.047,.36,.795,body)
    b.side(x,2.6815,8.49575,.4135,.795,body)
    b.side(x,2.3045,7.758,1.062,.041,body)
    b.side(x,3.0585,7.758,1.062,.041,body)
    if(b.near){
      b.window(s,1.392,1.304,2.6815,7.758,1.062,.713,.062,windscreen)
      b.box(s*1.367,3.019,7.758,.045,.045,1.114,vinyl)
      b.box(s*1.384,2.6815,7.747,.032,.711,.041,gasket)
    }else b.side(s*1.395,2.6815,7.758,1.062,.713,glassDark)
    b.side(s*1.396,1.898,7.737,1.211,.618,decal,dlpSigns.etcs)
    b.side(s*1.409,1.418,7.763,.888,.093,reflector)
    b.box(s*1.026,1.332,8.727,.467,.323,.247,safety)
    b.box(s*.893,1.342,8.788,.306,.314,.159,body)
    b.box(s*.719,1.356,8.785,.142,.214,.132,s===1?plug:umber)
    b.box(s*.621,3.594,8.68,.386,.149,.091,body)
    bezel(b,s*.124,3.571,8.778,.078,leading?amber:dullLamp)
    bezel(b,s*.893,1.342,8.873,.09,leading?marker:dullLamp)
    bezel(b,s*.659,3.584,8.736,.046,red)
    bezel(b,s*.463,3.584,8.736,.047,soot)
    hoses(b,8.807,1.071,s,true)
    if(!b.near)continue
    b.box(s*1.178,.892,8.751,.184,.354,.137,body)
    b.wire([[s*1.308,1.129,8.776],[s*1.311,.951,8.917],[s*1.192,.926,8.929],
      [s*1.172,1.233,8.922],[s*1.049,1.232,8.862]],.018,zincWhite)
    b.wire([[s*1.245,2.409,6.886],[s*1.308,2.409,6.771],
      [s*1.308,1.683,6.771],[s*1.245,1.683,6.886]],.017,steel)
    b.box(s*.965,1.972,6.824,.651,.836,.032,safety)
    b.end(6.779,s*.993,2.872,.419,.638,glassDark)
    b.box(s*.66,2.252,8.271,1.06,.174,.456,vinyl)
    b.box(s*.635,2.347,8.311,.391,.056,.363,iron)
    b.box(s*.694,2.602,7.301,.507,.704,.141,cab)
    b.box(s*.694,2.244,7.54,.524,.112,.431,vinyl)
    if(!b.close)continue
    b.rod([s*1.055,1.161,8.899],[s*1.055,1.225,8.879],.023,zinc)
    for(const x of [.859,1.105,1.24]){
      for(const y of [.889,1.108])b.rod([s*x,y,8.741],[s*x,y,8.764],.022,safety,7)
    }
    for(const z of [7.236,8.273])b.rod([s*1.399,2.344,z],[s*1.399,3.032,z],.011,gasket)
    b.rod([s*.447,3.692,8.372],[s*.447,3.749,8.372],.039,zinc)
  }
  if(!b.near)return
  b.box(0,3.419,7.831,1.793,.062,1.562,cab)
  b.box(0,2.011,8.293,2.558,.353,.548,cab)
  b.box(.732,1.903,8.795,.566,.663,.084,safety)
  b.end(8.844,.732,1.903,.474,.574,grille)
  b.box(-.691,2.397,8.346,.874,.109,.318,cab)
  b.box(-.691,2.476,8.398,.391,.188,.138,vinyl)
  b.end(8.326,-.691,2.486,.328,.116,glassDark)
  for(const x of [-.872,-.512]){
    b.rod([x,2.431,8.282],[x,2.604,8.216],.018,steel,7)
    b.rod([x,2.594,8.219],[x,2.646,8.203],.037,gasket,8)
  }
  if(leading)operator(b,-.691,2.307,7.742)
  if(!b.close)return
  for(let i=0;i<12;i++){
    const x=.511+i*.04
    b.box(x,1.903,8.853,.016,.568,.019,umber)
  }
  for(const y of [1.873,2.215]){
    for(const x of [.369,1.103])b.rod([x,y,8.771],[x,y,8.898],.026,gasket)
    b.rod([.369,y,8.893],[1.103,y,8.893],.017,iron)
  }
  b.box(.722,2.202,8.867,.184,.042,.049,reflector)
  b.box(0,1.219,8.871,.112,.069,.044,light)
  for(const m of [-1,0,1])b.box(0,1.251+m*.064,8.846,.528,.022,.018,umber)
  b.rod([-.991,.479,8.778],[-.991,.988,8.826],.017,steel)
  b.rod([-.887,.474,8.778],[-.887,.887,8.826],.021,cover)
}
export function dieselCab(b){
  dlpCab(b,true)
  // Rotate the unoccupied cab through 180 degrees. This preserves
  // glazing normals, lamp alignment, lettering and coupler handedness.
  const batches=[b.solid,b.windows],start=batches.map(g=>g.p.length)
  dlpCab(b,false)
  for(const [k,g] of batches.entries()){
    for(let i=start[k];i<g.p.length;i+=3){
      g.p[i]*=-1;g.p[i+2]*=-1
      g.n[i]*=-1;g.n[i+2]*=-1
    }
  }
}
