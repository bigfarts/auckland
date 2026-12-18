import {Finish as f,paint,sides,stainless,
  decal,clear,ink,roundRect,reverseUV} from './train-body.js'
import {lining,brushed,ivory,rubber} from './train-palette.js'
import {regionalBay} from './train-layout.js'
import {coffee,hearing,emergency,priority,destinationPlate,dlpSigns} from './train-labels.js'

const denim=paint(0x3e5787,f.moquette,.789)
const headrest=paint(0x626e80,f.lining,.431)
const shell=paint(0xb7b4b2,f.lining,.382)
const hinge=paint(0x6a6a69,f.lining,.374,.339)
const alloy=paint(0xa7a6a4,f.rail,.291,.426)
const cream=paint(0xe9e4d6,f.lining,.539)
const cabinet=paint(0x383333,f.lining,.361)
const orange=paint(0xff9f18,f.rail,.309)
const bronze=paint(0x916445,f.rail,.513)
const graphite=paint(0x262837,f.lining,.571)
const pointer=paint(0x62b453,f.button,.219)
const stop=paint(0xc73d29,f.rail,.38)
const diffuser=paint(0xffecd1,f.light,.271)
const plaster=paint(0xc8c5c1,f.ceiling,.333,.174)
const smoked=paint(0x342c35,f.lining,.154,.188)
const green=paint(0x3b9465,f.rail,.326)
const black=paint(0x1b2026,f.lining,.504)

function padded(b,x,y,z,w,h,r,depth,tilt,sign,m){
  // A padded panel has an inset rolled edge. Tilt is measured back
  // from the top of the seat, so opposite facing seats share the die.
  const profile=(gap,d)=>roundRect(x,y,w-gap,h-gap,r-gap*.37,2).map(([u,v])=>
    [u,v,z+sign*(d-(v-y)*tilt)])
  const rear=profile(.012,-depth*.5),rim=profile(0,depth*.24),front=profile(.024,depth*.5)
  b.skin(rear,rim,m);b.skin(rim,front,m)
  b.face(front,m);b.face(rear,m)
}
function seat(b,s,x,z,t){
  b.box(x,1.472,z,.426,.142,.439,denim)
  b.rod([x-.209,1.471,z+t*.212],[x+.209,1.471,z+t*.212],.066,denim,6)
  padded(b,x,1.791,z-t*.204,.418,.64,.079,.097,.182,t,denim)
  padded(b,x,1.83,z-t*.274,.432,.749,.079,.042,.182,t,shell)
  padded(b,x,2.099,z-t*.245,.426,.231,.074,.107,.163,t,headrest)
  b.box(x,1.415,z,.41,.062,.396,headrest)
  const rear=z-t*.309
  b.box(x,1.873,rear,.394,.027,.053,hinge)
  b.box(x,1.878,rear-t*.031,.051,.041,.023,graphite)
  if(Math.abs(x)>.756)return
  const u=x-s*.216
  b.rod([u,1.486,z-t*.068],[u,1.674,z-t*.168],.038,hinge)
  b.box(u,1.691,z,.045,.046,.341,headrest)
  b.rod([u-s*.023,1.693,z+t*.17],[u+s*.024,1.693,z+t*.17],.023,headrest)
  b.rod([u-s*.027,1.677,z-t*.15],[u+s*.025,1.677,z-t*.15],.029,alloy)
  b.wire([[u,1.988,z-t*.268],[u,2.133,z-t*.281],[u+s*.057,2.189,z-t*.294]],.017,ivory)
}
function table(b,s,z){
  const top=(h,d)=>roundRect(.78*s,z,.881-d,.622-d,.103,3).map(([x,u])=>[x,h,u])
  const a=top(1.773,.016),c=top(1.807,0),d=top(1.819,.019)
  b.skin(a,c,hinge);b.skin(c,d,alloy)
  b.face(d,cream);b.face(a,black)
  b.rod([s*.831,1.088,z],[s*.831,1.773,z],.042,brushed)
  b.box(s*.835,1.093,z,.129,.045,.391,hinge)
  b.box(s*.572,1.738,z,.204,.052,.093,graphite)
}
function bay(b,s,type){
  const {rows,tables}=regionalBay(type)
  for(const [z,t] of rows){
    if(!b.close){
      b.box(s*.771,1.479,z,.861,.166,.472,denim)
      b.box(s*.771,1.819,z-t*.223,.861,.652,.093,denim)
      b.box(s*.771,2.103,z-t*.238,.86,.186,.089,headrest)
      continue
    }
    b.box(s*.779,1.254,z,.078,.336,.227,hinge)
    b.box(s*.774,1.386,z,.786,.056,.108,alloy)
    seat(b,s,s*.984,z,t)
    seat(b,s,s*.533,z,t)
    b.box(s*.756,1.691,z,.037,.046,.335,headrest)
  }
  if(b.close)for(const z of tables)table(b,s,z)
}

function flyingHuia(b,x,y,z,w){
  // Black silhouettes on the clear vestibule screens.
  const p=(u,h)=>[x+w*u,y+Math.abs(w)*h,z]
  const feather=row=>b.face(row.map(([u,h])=>p(u,h)),black)
  feather([[-.5,-.09],[-.24,-.012],[-.052,.014],[.132,-.02],[.319,-.113],
    [.461,-.12],[.33,-.172],[.035,-.135],[-.191,-.116]])
  feather([[-.108,-.043],[-.024,.144],[-.164,.452],[-.247,.539],
    [.002,.419],[.126,.268],[.16,.127],[.111,-.061]])
  feather([[.011,-.087],[-.171,-.071],[-.321,-.211],[-.459,-.318],
    [-.261,-.289],[-.112,-.208]])
  feather([[-.39,-.093],[-.54,-.149],[-.59,-.217],[-.555,-.125],[-.463,-.073]])
}
function gearBay(b,end){
  const wall=end-1.906
  b.end(wall,0,2.135,2.4,2.137,cream)
  b.box(-.051,2.036,wall-.016,.926,1.928,.028,hinge)
  b.end(wall-.032,-.051,2.036,.903,1.909,black)
  b.end(wall-.036,-.051,2.04,.887,1.89,shell)
  for(const s of sides){
    const x=s*.743
    const pt=(w,h,off=0)=>[s*w,h,wall+off]
    b.rod(pt(.637,1.07,-.117),pt(.637,3.139,-.117),.024,alloy)
    b.box(s*1.035,1.243,wall-.692,.318,.331,1.224,hinge)
    b.box(s*1.061,1.933,wall-.691,.26,1.095,1.229,shell)
    b.side(s*.922,2.339,wall-.691,.488,.146,decal,reverseUV(dlpSigns.bikes))
    b.end(wall-.062,x,2.736,.286,.117,decal,reverseUV(s>0?dlpSigns.cycles:dlpSigns.staff))
    if(!b.close)continue
    for(const z of [wall-.302,wall-.644,wall-.996]){
      b.box(s*.892,1.801,z,.071,.71,.041,graphite)
      b.box(s*.848,1.899,z,.055,.086,.064,hinge)
      b.wire([[s*.83,1.917,z],[s*.769,1.878,z],[s*.795,1.666,z],
        [s*.868,1.561,z]],.012,black,5)
    }
    b.rod(pt(.883,1.384,-.103),pt(.883,1.384,-1.283),.024,alloy,8)
    b.rod(pt(.872,2.225,-.103),pt(.872,2.225,-1.283),.018,alloy,8)
    b.end(wall-.125,s*.924,2.637,.498,.641,clear)
    flyingHuia(b,s*.913,2.619,wall-.128,.259*s)
  }
  if(!b.close)return
  b.end(wall-.041,-.052,2.532,.428,.093,decal,reverseUV(dlpSigns.staff))
  b.end(wall-.044,-.052,2.192,.188,.219,decal,reverseUV(dlpSigns.noSmoke))
  b.end(wall-.045,.521,2.611,.147,.225,decal,reverseUV(dlpSigns.fire))
  b.box(-.051,1.178,wall-.047,.87,.137,.014,stainless)
  for(const y of [1.241,1.917,2.791])b.box(.384,y,wall-.054,.034,.11,.038,alloy)
  b.rod([-.412,1.94,wall-.036],[-.412,1.94,wall-.109],.031,hinge,9)
  b.rod([-.412,1.94,wall-.109],[-.264,1.94,wall-.109],.017,alloy,8)
  b.deck(0,1.074,wall-.483,1.221,.941,rubber)
  b.box(.511,2.256,wall-.07,.086,.203,.077,graphite)
  b.end(wall-.111,.511,2.257,.062,.109,green)
}

function arch(b,s,z,t,active){
  // Glazed orange vestibule divider. The radius follows the large
  // crescent cut-out between the stainless post and the outer skin.
  const face=(x,y,dist=0)=>[s*x,y,z+dist*t]
  const outside=[face(.622,1.071),face(1.272,1.071),face(1.272,3.076),face(.622,3.076)]
  const point=(i,d)=>{
    const a=i/12*Math.PI
    return face(.623+.579*Math.sin(a),2.077-.793*Math.cos(a),d)
  }
  const arc=Array.from({length:13},(_,i)=>point(i,0))
  b.face(arc,clear)
  b.rod(face(.611,1.071),face(.611,3.129),.021,alloy,8)
  b.box(.988*s,1.154,z,.722,.167,.061,orange)
  b.box(.987*s,2.984,z,.729,.181,.078,orange)
  if(!b.close)return
  for(let i=0;i<12;i++){
    const lo=arc[i],hi=arc[i+1]
    for(const d of [-.026,.026])b.face([point(i,d),point(i+1,d),face(1.27,hi[1],d),face(1.27,lo[1],d)],orange)
    b.face([point(i,-.026),point(i+1,-.026),point(i+1,.026),point(i,.026)],orange)
  }
  b.box(.989*s,1.264,z,.731,.056,.054,orange)
  b.box(.989*s,2.897,z,.731,.063,.056,orange)
  b.box(1.243*s,2.052,z,.068,1.776,.062,orange)
  b.wire([...arc],.008,bronze,4)
  b.rod(face(.611,1.072),face(.611,1.113),.038,hinge,9)
  for(const dir of sides){
    const v=z+dir*.051
    b.end(v,.973*s,2.963,.149,.095,decal,Math.sign(v)===dir?emergency:reverseUV(emergency))
  }
  const faceZ=z+t*.053
  flyingHuia(b,.948*s,2.331,faceZ,.248*s)
  const x=s*.945
  b.box(x,1.986,z,.489,.142,.118,orange)
  b.box(x,1.986,z,.457,.111,.144,graphite)
  // Only one side has the pair of illuminated release buttons.
  // The opposite unit has an assistance button and a speaker grille.
  for(const dir of sides){
    const button=(u,r,m)=>{
      const q=h=>[u*s,1.986,z+dir*h]
      b.rod(q(.071),q(.082),r,orange,8)
      b.rod(q(.083),q(.095),r*.69,m,8)
    }
    button(1.071,.047,stop)
    if(active)button(.832,.047,pointer)
    else b.rod([.832*s,1.986,z+dir*.072],[.832*s,1.986,z+dir*.081],.043,hinge,8)
  }
  if(active){
    b.box(s*1.12,2.791,z,.168,.241,.131,orange)
    b.end(z-t*.071,s*1.119,2.792,.127,.194,ivory)
    b.end(z+t*.071,s*1.119,2.792,.127,.194,hinge)
  }
}

function overhead(b,end){
  b.deck(0,3.218,0,1.387,2*end,plaster)
  for(const s of sides){
    const profile=[[.649,3.218],[.747,3.166],[.786,3.069],[.84,3.021],
      [.964,3.006],[1.17,2.944],[1.284,2.887]]
    const ring=z=>profile.map(([x,y])=>[x*s,y,z])
    b.skin(ring(-end),ring(end),cream,false)
    b.box(s*.951,3.011,0,.144,.047,2*end-.472,diffuser)
    b.rod([s*.698,3.184,-end],[s*.698,3.184,end],.012,alloy)
    if(!b.close)continue
    for(let z=-end+.822;z<end-.196;z+=1.337){
      b.rod([s*.847,3.008,z],[s*1.061,2.988,z],.012,alloy,5)
      b.rod([s*.423,3.225,z],[s*.423,3.208,z],.058,alloy,8)
      b.rod([s*.423,3.211,z],[s*.423,3.203,z],.046,diffuser,8)
    }
    for(let z=-end+1.48;z<end-.841;z+=4.11){
      b.box(s*.302,3.19,z,.124,.072,.125,lining)
      b.rod([s*.302,3.166,z],[s*.302,3.119,z],.054,smoked,8,.032)
    }
  }
}
function hatch(b,s,z){
  b.box(s*.989,2.121,z,.769,2.133,.086,graphite)
  if(!b.close)return
  b.rod([s*.604,1.079,z],[s*.604,3.089,z],.023,alloy)
  b.box(s*1.223,2.088,z,.036,2.019,.17,bronze)
  b.box(s*.899,2.859,z,.645,.032,.136,bronze)
  for(const t of sides){
    const v=z+t*.046
    b.end(v,.93*s,2.954,.608,.09,decal,Math.sign(v)===t?coffee:reverseUV(coffee))
    b.end(v,1.039*s,2.547,.268,.246,decal,Math.sign(v)===t?priority:reverseUV(priority))
  }
}
function galley(b){
  // Counter and equipment line the negative-X side of the SRC. The
  // centre and opposite half remain clear through the vestibules.
  b.box(-.983,1.556,0,.651,.962,7.613,graphite)
  b.box(-.844,1.59,.748,.779,.988,4.619,graphite)
  b.box(-.858,2.011,.639,.898,.099,4.991,alloy)
  b.box(-1.165,2.561,-.671,.242,.967,5.908,cream)
  b.box(-.81,2.963,.382,.997,.38,5.041,cabinet)
  b.box(-.466,2.772,.382,.122,.032,4.995,diffuser)
  b.box(.958,1.348,0,.494,.574,4.12,shell)
  b.box(.966,1.605,0,.509,.11,4.136,denim)
  b.box(1.208,1.892,0,.096,.574,4.136,denim)
  for(const s of sides)hatch(b,-1,s*4.782)
  if(!b.close)return
  // Sandwich cabinet, espresso machine, cups, parcel shelf and sink.
  b.box(-.894,2.119,3.113,.748,.146,1.169,alloy)
  b.box(-.877,2.696,3.089,.772,.087,1.201,alloy)
  b.side(-.488,2.48,3.113,1.119,.459,clear)
  for(const z of [2.55,3.659]){
    b.end(z,-.866,2.477,.766,.452,clear)
    b.rod([-.483,2.161,z],[-.483,2.682,z],.016,stainless)
  }
  for(const h of [2.198,2.348,2.497]){
    b.box(-.859,h,3.092,.739,.017,1.165,alloy)
    for(const z of [2.689,2.922,3.153,3.388,3.571]){
      b.box(-.687,h+.047,z,.177,.08,.132,h>2.4?green:h>2.3?cream:bronze)
      b.box(-.597,h+.047,z,.016,.058,.067,ivory)
    }
  }
  b.box(-.914,2.148,-.937,.518,.121,1.006,black)
  b.box(-1.021,2.374,-.937,.289,.45,1.006,smoked)
  b.box(-.83,2.54,-.937,.462,.174,.96,stainless)
  for(const i of sides){
    const z=-.937+.17*i
    b.rod([-.729,2.415,z],[-.729,2.489,z],.072,ink,8)
    b.rod([-.711,2.443,z],[-.516,2.43,z+.022],.019,black)
    b.rod([-.701,2.207,z],[-.701,2.337,z],.033,cream,9,.05)
  }
  for(const z of [-.332,-.197,-.062,.073]){
    b.rod([-.741,2.063,z],[-.741,2.342,z],.046,cream,8,.033)
    b.rod([-.741,2.144,z],[-.741,2.214,z],.046,cabinet,8,.039)
  }
  b.box(-.875,2.096,1.723,.59,.068,.63,alloy)
  b.box(-.869,2.132,1.697,.487,.01,.526,hinge)
  b.wire([[-1.118,2.117,1.71],[-1.118,2.349,1.71],[-1.046,2.435,1.71],
    [-.908,2.435,1.71],[-.88,2.325,1.71]],.018,stainless)
  b.side(-.304,2.948,.54,1.671,.222,decal,reverseUV(coffee))
  for(const s of sides)b.side(.937,2.126,s*3.446,.394,.084,decal,reverseUV(dlpSigns.store))
  for(const s of sides){
    const z=3.446*s
    b.box(1.126,1.672,z,.297,1.199,1.712,cream)
    b.box(.961,1.671,z,.048,1.11,1.603,shell)
    b.rod([.889,1.976,z-.479],[.889,1.976,z+.486],.02,alloy)
  }
}

export function regionalInterior(b,type,end,d){
  if(!b.near)return
  overhead(b,end)
  for(const s of sides){
    bay(b,s,type)
    for(const z of [-d,d]){
      const t=-Math.sign(z)
      arch(b,s,z+t*.943,t,t===s)
      if(b.close){
        const x=s*1.208,u=z+1.121*t
        b.box(x,2.786,u,.113,.197,.242,graphite)
        b.side(s*1.147,2.781,u,.215,.051,decal,reverseUV(hearing))
        b.rod([s*.611,3.057,z-.718],[s*.611,3.057,z+.718],.019,alloy,8)
        for(const v of [z-.421,z+.421])b.wire([[s*.61,3.069,v],[s*.61,2.876,v-.072],
          [s*.61,2.786,v],[s*.61,2.876,v+.072],[s*.61,3.069,v]],.012,black,4)
      }
    }
  }
  if(type==='driving')gearBay(b,end)
  if(!b.close)return
  for(const z of [-d,d]){
    b.deck(0,1.073,z,2.413,1.626,rubber)
    for(const t of sides)b.deck(0,1.075,z+t*.829,2.498,.034,alloy)
    b.box(0,3.104,z,.835,.161,.121,graphite)
    for(const t of sides){
      const u=z+t*.069
      b.end(u,0,3.106,.458,.12,decal,Math.sign(u)===t?destinationPlate:reverseUV(destinationPlate))
    }
  }
  if(type==='cafe')galley(b)
}
