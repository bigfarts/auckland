import {seaway,roomLights,saloon} from './ferry-seaway.js'
import {garage} from './seaway-access.js'
import {sign} from './seaway-finish.js'

export const red=0xc31c21,lip=0xd82a2d,oxide=0x9c1b1c
export const dark=0x222831,iron=0x72797c,steel=0xb4bcbf,white=0xe5e6dd,yellow=0xe2b335
export const glass=0x1a2e38
export const p=(u,d,y)=>[u,y,-d]
export function bar(b,a,c,r=.027,col=steel){
  b.pipe(a,c,r,col,'marine',r,6,false)
}
export function rail(b,x,d,u,v,y=0,h=1.076){
  const point=(t,k)=>p(x+(u-x)*t,d+(v-d)*t,y+k)
  const n=Math.ceil(Math.hypot(x-u,d-v)/1.426)
  if(b.level){
    b.line(...point(0,h),...point(1,h),.062,.069,steel,'marine')
    for(let i=0;i<=n;i++)b.line(...point(i/n,0),...point(i/n,h),.047,.049,iron)
  }else{
    for(const k of [.253,.502,.757])bar(b,point(0,k*h),point(1,k*h),.014)
    for(let i=0;i<=n;i++)bar(b,point(i/n,0),point(i/n,.135),.051,iron)
    b.line(...point(0,.063),...point(1,.063),.126,.046,iron)
  }
}
export function deck(b,x,a,u,d,y,col=0x757c7c,edge=0x7f322f,h=.16){
  const x0=Math.min(x,u),x1=Math.max(x,u),d0=Math.min(a,d),d1=Math.max(a,d)
  b.box((x0+x1)*.5,y-h*.5-.004,-(d0+d1)*.5,x1-x0,h,d1-d0,edge,'linkPaint')
  b.face('landing',col,p(x0,d0,y),p(x1,d0,y),p(x1,d1,y),p(x0,d1,y),[x0,d0,x1,d0,x1,d1,x0,d1])
}
function hull(b,side){
  const section=([d,w,c,y])=>{
    const pt=(x,h,z=0)=>p(x*side,d+z,h)
    return [pt(w,.021),pt(w-.022,-.119),pt(w-.151,-.204),
      pt(w-.21,y),pt(w-.23,y-.123),pt(w-.289,y-.684),pt(w-.607,y-1.139),
      pt(c+.235,y-1.151),pt(c-.038,y-.485),pt(c,-.623),pt(c-.318,-.381)]
  }
  const list=[[.27,6.71,3.122,-1.087],[.94,7.001,3.112,-1.13],[2.16,7.206,3.089,-1.17],
    [5.4,7.242,3.131,-1.17],[16.357,7.25,3.18,-1.17],[27.22,7.25,3.584,-1.17],
    [31.76,7.229,4.041,-1.17],[34.13,7.152,4.526,-1.173],[35.8,7.02,5.119,-1.16],
    [36.77,6.825,5.462,-1.109],[37.524,6.519,5.542,-.98],[37.85,6.161,5.703,-.654]].map(section)
  const colours=[red,0x6d2828,0xba2027,0x382839,0x154675,0x183354,0x152736,0x13293c,0x5f3432,0x73322f]
  const ao=[.87,.78,.585,1,.929,.672,.571,.398,.398,.49,.342]
  for(let i=1;i<list.length;i++){
    const a=list[i-1],v=list[i]
    for(let j=0;j<10;j++){
      const shade=[ao[j],ao[j],ao[j+1],ao[j+1]]
      const face=[a[j],v[j],v[j+1],a[j+1]]
      if(side===1)face.reverse()
      b.face('linkPaint',colours[j],...face,null,shade)
    }
  }
  for(const q of [list[0],list.at(-1)]){
    b.face('linkPaint',oxide,q[0],q[2],q[9],q[10])
    b.face('linkPaint',red,q[2],q[3],q[8],q[9])
    b.face('linkPaint',0x1b3857,q[3],q[6],q[7],q[8])
  }
}
function bulwark(b,s){
  const x=s*7.164
  const point=(d,y)=>p(x,d,y)
  if(b.level){
    b.box(x,.42,-17.35,.141,.842,33.56,red,'linkPaint')
    b.box(x,.867,-17.353,.227,.077,33.649,lip,'linkPaint')
    const a=[point(34.13,-.027),p(s*6.203,37.849,-.027),p(s*6.317,38.39,.963),point(34.13,.845)]
    b.face('linkPaint',red,...a)
    b.line(...a[2],...a[3],.081,.248,lip,'linkPaint')
    b.box(x,-.115,-17.493,.199,.13,32.721,0x342929,'marine')
    // Forward ramp horns extend beyond the hull, with the lifting
    // sheaves ahead of the gate rather than on its moving plate.
    const u=5.411*s
    b.box(u,.59,-37.118,.483,1.21,4.71,red,'linkPaint')
    b.box(u,1.276,-38.891,.502,.562,4.23,lip,'linkPaint')
    b.line(u,.074,-37.533,u,1.222,-40.93,.506,.465,red,'linkPaint')
    b.line(x,.546,-33.052,u,.544,-35.917,1.113,.137,red,'linkPaint')
    b.box(u,1.541,-36.337,.097,.523,.109,iron)
    b.box(u,1.791,-36.337,.232,.078,.206,0xfff0cb,'archLantern')
    b.pipe(p(u-s*.27,40.732,1.297),p(u+s*.27,40.732,1.297),.199,iron,'marine',.199,10)
    bar(b,p(u,40.732,1.267),p(u,40.732,-.33),.023,dark)
    const name=(row,d,w,y,h,off=.097)=>{
      sign(b,row,x+off*s,d-s*w*.5,x+off*s,d+s*w*.5,y,h)
    }
    name(1,31.6,3.74,.196,.531)
    name(0,30.931,4.483,-1.065,.673,-.014)
    if(s===1)name(0,17.37,4.684,.117,.662)
    return
  }
  for(let i=0;i<=19;i++){
    const d=1.24+i*1.678
    b.line((7.042-.082)*s,.029,-d,7.07*s,.844,-d,.064,.072,oxide,'linkPaint')
    b.box(6.974*s,.045,-d,.218,.084,.249,oxide,'linkPaint')
  }
  for(const d of [2.318,10.631,18.974,26.381,29.057]){
    b.box(x+s*.084,.218,-d,.019,.279,.68,0x232627)
    for(const k of [-1,1]){
      const a=x+s*.097
      bar(b,p(a,d+k*.226,.111),p(a,d+k*.226,.337),.046,steel)
      b.box(6.688*s,.076,-d,.442,.134,.625,0x474649)
      bar(b,p(6.688*s,d+k*.149,.151),p(6.688*s,d+k*.149,.344),.087,dark)
      bar(b,p(6.688*s,d+k*.149,.331),p(6.688*s,d+k*.149,.379),.115,dark)
    }
  }
  // Hydraulic lifting gear, reeved through the two bow horns.
  const horn=5.411*s
  bar(b,p(horn,40.667,.363),p(horn,40.667,1.294),.021,iron)
  bar(b,p(horn,40.782,-.073),p(horn,40.782,1.294),.021,dark)
  for(const t of [-1,1]){
    const a=horn+t*.244
    bar(b,p(a,40.732,1.297),p(a+.066*t,40.732,1.297),.083,dark)
    b.box(a,1.309,-37.381,.041,.361,.779,oxide,'linkPaint')
    for(const h of [1.189,1.409])for(const d of [37.098,37.667])
      b.box(a+t*.021,h,-d,.034,.054,.053,steel,'marine')
    bar(b,p(a,38.031,1.227),p(a,40.316,1.227),.024,iron)
  }
  for(const y of [.193,.473,.719])
    bar(b,p(5.131*s,35.497,y),p(5.131*s,36.046,y),.038,yellow)
  for(let i=0;i<8;i++)
    b.box(7.051*s,-.366-i*.115,-29.747,.027,.028,i%4===0?.231:.108,white)
  for(const h of [.226,.52])bar(b,p(5.145*s,35.31,h),p(5.143*s,37.56,h),.024)
}

// Ramp coordinates are relative to the hinge. Pitch is applied to
// the assembled mesh, including pedestrian plate and diagonal cleats.
export function bowRamp(b,detail){
  const w=seaway.rampHalf,l=seaway.ramp
  b.box(0,-.119,-l*.45,w*2,.216,l*.898,0x606766,'marine')
  b.box(0,-.044,-l*.948,w*2,.079,l*.104,0x797d79,'marine')
  for(const x of [-w,-1.776,1.656,3.314,w]){
    b.box(x,-.094,-l*.446,.102,.262,l*.891,iron,'marine')
    b.box(x,.034,-l*.475,.044,.013,l*.946,0xbec0ae)
  }
  b.box(4.172,.009,-l*.494,1.483,.033,l*.986,0x4d7565)
  for(const x of [3.386,4.914])b.box(x,.037,-l*.495,.084,.018,l*.989,yellow)
  for(const s of [-1,1]){
    const x=s*(w-.034)
    b.line(...p(x,.242,.967),...p(x,7.651,.913),.055,.058,iron,'marine')
    for(const d of [.24,2.076,3.926,5.824,7.65])
      b.box(x,.451,-d,.054,.903,.061,steel,'marine')
    if(detail){
      b.line(...p(x,.242,.495),...p(x,7.649,.464),.035,.029,steel,'marine')
      bar(b,p(x,7.651,.913),p(x,8.451,.063),.031)
      b.box(x,-.119,-7.744,.143,.352,.411,0xab4137,'marine')
    }
  }
  if(!detail)return
  for(let j=0;j<28;j++){
    const d=.382+.312*j
    for(const [x,u] of [[-4.855,-1.852],[-1.696,1.564],[1.746,3.218],[3.496,4.843]])
      b.line(...p(x,d,.042),...p(u,d+.153,.042),.018,.046,steel,'marine')
  }
  for(const d of [.126,8.638,9.23])b.box(0,.052,-d,10.052,.031,.065,yellow)
  for(let i=-6;i<=6;i++){
    const x=i*.773
    bar(b,p(x-.284,8.436,-.027),p(x+.284,8.436,-.027),.071,dark)
    for(const d of [.208,8.368,8.642])
      bar(b,p(x,d,.044),p(x,d,.064),.044,steel)
  }
}

// The hinge is just above deck level. The plate stays shallow at sea,
// as on Seaway II, and comes down to the exact threshold when berthed.
export function rampAngle(b){
  const f=b.model
  if(b.gate)return Math.atan2(b.gate.y+.021-f.y,b.gate.gap+.327)
  const atStart=b.dist<b.path.total*.5
  const site=atStart?b.path.from:b.path.to
  const d=atStart?b.dist:b.path.total-b.dist
  const v=Math.min(1,d/11.873)
  const pitch=Math.atan2(site.y+.021-f.y,site.gap+.327)
  return pitch+(.143-pitch)*v*v*(3-2*v)
}

function truck(b,{u,d,length}){
  // A high-sided delivery lorry occupies two car bays on the open side.
  const front=d+length*.5,back=d-length*.5
  const cab=front-1.119,hold=d-1.186
  if(b.level){
    b.box(u,.629,-d,1.911,.54,length-.4,dark)
    b.box(u,2.146,-hold,2.323,2.416,length-2.407,0x395060,'marine')
    b.box(u,1.284,-cab,2.294,1.034,2.198,0xd8a038,'marine')
    b.box(u,2.096,-cab,2.288,.77,2.189,glass,'marine')
    b.box(u,2.584,-cab,2.321,.247,2.21,0xc28a29,'marine')
    b.box(u,1.117,-front,1.831,.826,.077,dark)
    b.box(u,.639,-front,2.337,.259,.082,iron,'marine')
    b.box(u,2.141,-back,2.27,2.342,.062,0xe6e6df)
    for(const s of [-1,1]){
      const x=u+s*1.026
      for(const t of [back+1.143,back+2.387,front-1.269]){
        b.pipe(p(x-s*.175,t,.476),p(x+s*.147,t,.476),.472,0x232527,'paint',.472,10)
        b.pipe(p(x+s*.147,t,.476),p(x+s*.162,t,.476),.267,iron,'marine',.267,10)
      }
      b.box(x,1.044,-front,.296,.287,.108,0xe2dfcb,'marine')
      const a=u+s*1.168
      sign(b,0,a,hold-s*1.76,a,hold+s*1.76,1.843,.76)
    }
    return
  }
  const cabPaint=0xca8d27
  // A curved sun visor, paired wipers and a roof fairing break up
  // the silhouette of the cab at eye level from the pedestrian lane.
  b.face('marine',cabPaint,p(u-1.083,front-.274,2.701),p(u+1.083,front-.274,2.701),
    p(u+1.024,front-1.684,3.256),p(u-1.024,front-1.684,3.256))
  b.box(u,2.516,-front,2.385,.093,.324,0x303236,'marine')
  b.box(u,2.418,-front-.006,2.287,.063,.069,iron,'marine')
  b.box(u,1.719,-front-.003,2.292,.091,.075,dark)
  b.box(u,1.572,-front-.014,1.132,.107,.043,0x9b682a)
  b.box(u,1.341,-front-.047,1.597,.088,.024,0x383b3c)
  b.box(u,1.277,-front-.061,.421,.217,.034,steel)
  b.box(u,1.276,-front-.088,.336,.154,.041,dark)
  b.box(u,.614,-front-.049,.481,.129,.019,white)
  b.box(u,.374,-back+.036,2.258,.219,.197,iron)
  b.box(u,.531,-back+.141,1.082,.169,.073,dark)
  b.box(u,2.159,-back+.058,.094,2.367,.046,steel,'marine')
  b.box(u,1.046,-back+.144,2.196,.102,.091,yellow)
  for(let i=0;i<5;i++)
    b.box(u,.879+i*.099,-front-.046,1.571-i*.051,.029,.032,steel,'marine')
  for(const s of [-1,1]){
    const x=u+1.134*s
    const rim=x+s*.037
    const point=(d,y)=>p(rim,d,y)
    b.face('marine',cabPaint,p(x,front-.284,2.68),p(u+s*1.024,front-1.684,3.256),
      p(u+s*1.024,front-2.133,3.256),p(x,front-2.133,2.687))
    bar(b,p(x,front-.341,2.394),p(u+s*1.332,front-.095,2.369),.025,dark)
    bar(b,p(x,front-.27,1.743),p(u+s*1.321,front-.072,1.791),.025,dark)
    b.box(u+s*1.282,2.074,-front+.203,.194,.347,.051,steel,'marine')
    b.box(u+s*1.039,1.026,-front-.061,.279,.256,.023,iron)
    b.box(u+s*1.109,.886,-front-.08,.131,.087,.043,0xe58931)
    for(const dx of [-.078,.065]){
      const z=u+s*(1.01+dx)
      bar(b,p(z,front+.069,1.081),p(z,front+.104,1.081),.057,0xe3e4de)
    }
    for(const h of [.473,.62,.766]){
      b.box(x,h,-front+.366,.169,.055,.503,dark)
      b.box(rim,h+.029,-front+.347,.093,.03,.452,steel,'marine')
    }
    bar(b,p(u+s*.741,front+.019,1.723),p(u+s*.319,front+.019,1.924),.021,dark)
    bar(b,p(u+s*.173,front+.023,1.952),p(u+s*.898,front+.023,1.869),.023,dark)
    for(const offs of [1.657,2.107]){
      b.box(x,2.059,-front+offs,.092,.814,.078,cabPaint)
      b.box(x,1.251,-front+offs,.041,.964,.017,0x70542a)
    }
    b.box(x,2.061,-front+1.906,.052,.824,.456,cabPaint)
    b.box(rim,1.751,-cab,.03,.073,1.611,0x323232)
    b.box(x,1.013,-cab,.065,.077,1.923,0xb37820)
    b.box(x,1.413,-front+1.38,.179,.099,.261,dark)
    // Mudguards, hubs, tie-downs, rear hinges and side markers.
    for(const t of [back+1.143,back+2.387,front-1.269]){
      const y=.476
      bar(b,point(t,y),p(rim+.081*s,t,y),.161,0x3a4345)
      bar(b,p(rim+.083*s,t,y),p(rim+.094*s,t,y),.126,iron)
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3
        const h=y+.198*Math.sin(a),d=t+.198*Math.cos(a)
        b.box(rim,h,-d,.053,.039,.041,steel,'marine')
      }
      for(let i=0;i<6;i++){
        const at=j=>point(t+.513*Math.cos(j*Math.PI/6),y+.513*Math.sin(j*Math.PI/6))
        bar(b,at(i),at(i+1),.051,dark)
      }
    }
    b.box(u+s*.914,.514,-back-4.714,.455,.479,2.683,iron,'marine')
    b.box(rim,.426,-back-4.717,.065,.094,2.801,steel,'marine')
    b.box(rim,3.337,-hold,.078,.086,7.197,steel,'marine')
    for(const y of [1.318,2.24,3.033])
      b.box(u+s*1.004,y,-back+.059,.236,.099,.163,0x858a87,'marine')
    for(const y of [.48,.741])b.box(u+s*.962,y,-back+.163,.262,.098,.097,0xbe3022)
    for(let i=0;i<4;i++)
      b.box(rim,.983,-back-.442-i*2.092,.073,.072,.168,0xd79027)
    b.box(x,2.023,-front+.055,.091,.973,.114,0xb77f26)
    b.box(u+1.276*s,2.021,-front+.093,.235,.418,.185,dark)
    b.box(x,1.37,-cab,.061,.068,.251,steel)
    b.box(x,2.156,-back,.041,2.33,.133,steel)
    b.box(x,.972,-hold,.094,.081,7.393,white)
    b.box(u+.51*s,2.177,-back+.011,.042,2.292,.182,iron)
    for(let i=0;i<=10;i++)
      b.box(x,1.154,-(back+.32+i*.661),.098,.297,.048,steel,'marine')
  }
}

function carDeck(b){
  const {l}=seaway
  if(b.level){
    deck(b,-7.176,.413,7.176,34.13,0,0x686e6a,oxide,.393)
    b.face('landing',0x707777,p(-7.176,34.13,0),p(7.176,34.13,0),p(6.199,l,0),
      p(-6.199,l,0),[-7.176,34.13,7.176,34.13,6.199,l,-6.199,l])
    b.box(0,-.254,-l+.235,11.7,.499,.432,oxide,'linkPaint')
    b.box(0,-.259,-35.837,12.511,.328,3.635,oxide,'linkPaint')
    for(const s of [-1,1]){
      hull(b,s)
      bulwark(b,s)
    }
    b.box(0,.557,-.521,13.512,1.112,.222,red,'linkPaint')
    b.box(0,1.119,-.522,13.639,.073,.274,lip,'linkPaint')
    for(const u of [-6.636,-4.009,-1.365,1.321,4.658,6.709])
      b.box(u,.007,-17.861,.066,.017,31.752,0xb9ac78)
    // A continuous footway runs beside the high-vehicle lane.
    b.box(5.693,.006,-23.338,1.727,.016,23.999,0x537667)
    b.box(4.205,.014,-35.969,1.479,.018,3.611,0x5c7c69)
    for(const u of [4.841,6.548])b.box(u,.024,-23.268,.096,.016,23.434,yellow)
    for(const d of [4.33,...roomLights]){
      b.box(1.552,1.443,-d,.172,2.881,.279,oxide,'linkPaint')
      b.box(1.552,.423,-d,.188,.254,.291,yellow)
    }
    // Continuous under-deck shade stops direct light showing through
    // the open sides of the vessel in the middle display range.
    for(const q of garage){
      b.box(q.u,.019,-q.d,q.w*1.921,.022,q.length*.911,0x343939)
      if(q.truck)truck(b,q)
    }
    return
  }
  for(const s of [-1,1])bulwark(b,s)
  for(const q of garage){
    if(q.truck)truck(b,q)
    for(const s of [-1,1]){
      const z=-q.d+s*.284*q.length
      b.box(q.u,.023,z,2*q.w-.019,.014,.545,0x272a2a)
      b.box(q.u+s*q.w*.832,.068,z-.382,.217,.114,.182,0xb9933c)
    }
  }
  for(let i=0;i<10;i++){
    const d=13.46+2.241*i
    for(const s of [-1,1]){
      b.line(...p(5.706+s*.218,d+.13,.028),...p(5.706,d-.082,.028),.009,.052,white)
    }
  }
  for(const d of roomLights){
    b.box(-2.691,saloon-.235,-d,8.492,.139,.191,iron,'marine')
    for(const s of [-1,1]){
      const x=-2.691+.941*s
      b.box(x,saloon-.279,-d,.142,.096,1.496,white)
      b.box(x,saloon-.332,-d,.096,.027,1.371,0xe0ded0,'archLantern')
    }
  }
  for(let j=0;j<18;j++){
    const u=-4.949+.581*j
    bar(b,p(u,37.674,.036),p(u+.39,37.674,.036),.074,dark)
  }
}
export function blockedGate(b){
  // The chain is latched across the entire ramp before it lifts.
  for(let i=0;i<24;i++){
    const a=i/24,c=(i+1)/24
    const sag=t=>.984-.386*Math.sin(Math.PI*t)**2
    b.line(...p(-5.158+a*10.316,37.141,sag(a)),...p(-5.158+c*10.316,37.141,sag(c)),
      .057,.069,i%2?white:red)
  }
  b.box(4.168,.763,-37.138,1.038,.27,.053,yellow)
  sign(b,7,3.661,37.102,4.675,37.102,.64,.25)
}
export function lowerDeck(b){carDeck(b)}


export function seawayProxy(b){
  const box=(x,d,y,w,l,h,c)=>b.box(x,y,-d,w,h,l,c,'linkPaint')
  for(const s of [-1,1]){
    box(s*5.541,18.987,-.924,3.167,36.684,2.292,oxide)
    box(s*7.079,17.615,.405,.28,34.058,.83,lip)
    box(s*5.377,37.094,.744,.718,4.914,1.463,red)
  }
  box(0,18.875,-.194,13.926,37.383,.405,iron)
  box(-2.652,11.967,3.32,8.731,22.73,.882,red)
  box(-2.652,13.896,4.442,8.738,18.693,1.371,glass)
  box(-2.652,11.428,5.386,8.747,21.711,.511,lip)
  box(-2.747,24.377,4.638,6.156,3.64,1.77,glass)
  box(-2.747,23.071,6.606,8.559,3.18,2.184,red)
  box(-2.691,14.123,8.079,8.826,16.479,.251,white)
  box(-.858,24.183,9.3,.144,.184,4.502,red)
  for(const s of [-1,1])for(const d of [5.719,12.992,19.638])
    box(-2.691+s*4.233,d,1.782,.283,.378,2.873,red)
  for(const d of [6.893,15.766,21.532])
    box(-6.878,d,6.816,.111,.118,2.549,steel)
  for(const d of [4.54,14.82,33.27])box(2.091,d,.792,2.081,4.256,1.563,0x888d8e)
  box(2.781,23.519,1.631,2.293,9.343,3.127,0x3d5261)
  box(0,42.007,.072,9.996,8.965,.281,iron)
}
