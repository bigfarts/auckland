import {observation,portWall,roofLights,roomLights,saloon,saloonWall,saloonX,
  seawayNavigation,stairs} from './ferry-seaway.js'
import {benches,booths,loungeRows,topRows} from './seaway-access.js'
import {red,lip,oxide,dark,iron,steel,white,yellow,glass,p,rail,bar,deck} from './seaway-hull.js'
import {sign} from './seaway-finish.js'
import {plate} from './quay-ferry-signs.js'

const timber=0x987452,blue=0x2e5468,aisle=0x5b6464
const y1=saloon,y2=observation
function flight(b,a){
  const {x,w,base,top,steps:n}=a
  const at=(t,s,h=0)=>p(x+w*s,a.a+t*(a.b-a.a),base+t*(top-base)+h)
  const rise=(top-base)/n,run=(a.b-a.a)/n
  for(const side of [-1,1]){
    if(b.level){
      b.line(...at(0,side,-.109),...at(1,side,-.109),.312,.087,iron,'marine')
      bar(b,at(0,side,1.019),at(1,side,1.019),.035)
      for(let i=0;i<=4;i++)bar(b,at(.25*i,side),at(.25*i,side,1.019),.027,iron)
    }else{
      for(let j=1;j<=3;j++)bar(b,at(0,side,j*.24),at(1,side,j*.24),.017)
    }
  }
  if(b.level){
    b.line(...at(0,0,-.158),...at(1,0,-.158),.131,w*1.984,0x7f8684,'marine')
    return
  }
  for(let i=0;i<n;i++){
    const y=base+rise*(i+.5),d=a.a+run*(i+.5)
    b.box(x,y-rise*.5,-d,w*1.97,rise,Math.abs(run)+.003,iron,'marine')
    b.box(x,y+.002,-d+run*.381,w*1.89,.015,.051,i%4===0?yellow:white)
    b.box(x,y+.003,-d-run*.13,w*1.722,.009,.129,0x353a3b)
  }
}
function decks(b){
  for(const a of stairs)flight(b,a)
  if(b.level){
    deck(b,-7.127,.534,1.733,23.418,y1,aisle,red,.144)
    deck(b,1.733,.534,6.983,6.391,y1,0x777d7b,red,.183)
    const a=stairs[1],l=a.x-a.w,r=a.x+a.w
    deck(b,-7.127,.536,l,22.166,y2,aisle,red,.113)
    deck(b,l,.536,r,a.a,y2,aisle,red,.113)
    deck(b,l,a.b,r,22.166,y2,aisle,red,.113)
    deck(b,r,.536,1.733,22.166,y2,aisle,red,.113)
    for(const d of [.702,6.002]){
      b.box(6.84,y1*.5,-d,.207,y1,.209,red,'linkPaint')
      b.box(4.685,y1*.5,-d,.146,y1,.22,red,'linkPaint')
    }
    for(let i=0;i<4;i++){
      const d=.691+i*1.769
      b.box(.02,y1-.229,-d,13.434,.203,.137,0x8d292c,'linkPaint')
    }
  }
  // Aft apron and two separate no-step edges around the cut-outs.
  rail(b,-7.001,.62,6.855,.62,y1)
  rail(b,6.855,.62,6.855,6.303,y1)
  rail(b,1.719,5.499,4.947,5.499,y1)
  rail(b,-7.004,.635,-7.004,5.348,y1)
  rail(b,-7.002,.639,1.596,.639,y2)
  for(const u of [-7.002,1.596])rail(b,u,.639,u,22.038,y2)
  const a=stairs[1]
  for(const s of [-1,1])rail(b,a.x+a.w*s,a.a,a.x+a.w*s,a.b,y2)
  rail(b,a.x-a.w,a.a,a.x+a.w,a.a,y2)
  if(!b.level){
    // Anti-slip bands and clear deck identification at each flight.
    for(const a of stairs)for(const end of [0,1]){
      const d=(end?a.b:a.a)+Math.sign(a.b-a.a)*(end?.166:-.166)
      b.box(a.x,(end?a.top:a.base)+.007,-d,a.w*1.939,.016,.082,yellow)
    }
    sign(b,3,-6.454,1.881,-5.264,1.881,y2+.516,.236)
    sign(b,5,4.808,5.453,3.241,5.453,y1+.509,.226)
    sign(b,5,3.241,5.552,4.808,5.552,y1+.509,.226)
    for(const d of [2.134,4.763])for(const u of [-6.854,1.487])
      b.box(u,y2+.022,-d,.122,.034,.794,steel,'marine')
  }
}
function sideWindows(b,s){
  const x=s<0?portWall:saloonWall
  const y=y1+.867,h=y2-.427
  const face=(a,c,l,r,col,id='linkPaint',u=x)=>b.face(id,col,p(u,a,l),p(u,c,l),p(u,c,r),p(u,a,r))
  const posts=[5.34,9.84,14.286,18.732,23.178]
  if(b.level){
    face(5.337,23.18,y1,y,red)
    face(5.337,23.18,h,y2,lip)
  }
  for(let j=0;j<posts.length-1;j++){
    const a=posts[j],d=posts[j+1]
    const l=a+.291,r=d-.291,drift=-.866
    if(b.level){
      const point=(q,k)=>p(x,q,k)
      b.face('ferryGlass',glass,point(l,y),point(r,y),point(r+drift,h),point(l+drift,h))
      b.face('linkPaint',red,point(a-.291,y),point(a+.291,y),point(a+.291+drift,h),point(a-.291+drift,h))
      if(j===3)b.face('linkPaint',red,point(r,y),point(d+.18,y),point(d+.18,h),point(r+drift,h))
      b.line(...point(l,y),...point(r,y),.086,.071,dark)
      b.line(...point(l+drift,h),...point(r+drift,h),.084,.067,dark)
      for(const q of [l,r])b.line(...point(q,y),...point(q+drift,h),.078,.066,dark)
      if(s<0){
        const u=p(x,a,.775),v=p(x,a-1.342,y1)
        b.line(...u,...v,.41,.242,red,'linkPaint')
        if(j===3)b.line(...p(x,d,.775),...p(x,d-1.297,y1),.463,.244,red,'linkPaint')
      }
    }else{
      const u=x-s*.081
      face(a,d,y1+.016,y-.035,0xc4c3b7,'paint',u)
      face(a,d,h+.025,y2-.106,0xd2d0c9,'paint',u)
      b.box(u,y-.019,-(a+d)*.5,.136,.086,d-a,steel,'marine')
      const m=(l+r)*.5
      bar(b,p(u,m,y),p(u,m+drift,h),.024,iron)
      b.box(u,h+.087,-(a+d)*.5,.109,.063,d-a-.147,white)
    }
  }
  if(!b.level)return
  sign(b,0,x+.119*s,15.538-s*2.743,x+.119*s,15.538+s*2.743,y1+.025,.842)
  // The long forward braces leave a clear high-vehicle lane to starboard.
  b.line(...p(x,27.891,.792),...p(x,21.796,y2-.159),.779,.232,red,'linkPaint')
  b.line(...p(x,25.724,.081),...p(x,21.598,y1+.096),.449,.254,red,'linkPaint')
  b.box(x,y1-.066,-24.17,.269,.262,2.814,lip,'linkPaint')
}
function partitions(b){
  const left=portWall,right=saloonWall,doorA=-1.013,doorB=.751,aft=5.335
  if(b.level){
    for(const [a,c] of [[-5.082,doorA],[doorB,right]]){
      b.box((a+c)*.5,y1+.474,-aft,c-a,.948,.127,red,'linkPaint')
      b.box((a+c)*.5,y1+2.286,-aft,c-a,.568,.127,red,'linkPaint')
      b.face('ferryGlass',glass,p(a,aft,y1+.948),p(c,aft,y1+.948),p(c,aft,y1+2),p(a,aft,y1+2))
      for(const u of [a,c])b.box(u,y1+1.246,-aft,.096,2.492,.162,iron)
    }
    b.box(-.131,y1+2.366,-aft,1.833,.432,.166,red,'linkPaint')
    const h=23.163
    b.box(saloonX,y1+.466,-h,8.713,.932,.198,white)
    b.box(saloonX,y1+2.343,-h,8.73,.491,.192,white)
    for(let i=0;i<4;i++){
      const u=left+2.18*i
      b.face('ferryGlass',glass,p(u,h,y1+.931),p(u+2.183,h,y1+.931),p(u+2.183,h,y1+2.101),p(u,h,y1+2.101))
      b.box(u,y1+1.494,-h,.117,1.231,.176,dark)
    }
    b.box(-5.082,y1+1.219,-5.96,.094,2.393,1.395,0xe3e2df)
    return
  }
  sign(b,4,-.972,aft-.096,.71,aft-.096,y1+2.208,.279)
  plate(b,2,.247,-aft-.096,-.511,-aft-.096,y1+2.162,.238)
  b.box(-.131,y1+.031,-aft,1.714,.065,.173,steel,'marine')
  b.box(-.131,y1+.043,-aft+.147,1.719,.031,.055,yellow)
  for(const x of [doorA,doorB]){
    b.box(x,y1+1.079,-aft,.126,2.164,.147,0xe0dfd8)
    bar(b,p(x,aft-.131,y1+.748),p(x,aft-.131,y1+1.251),.024)
  }
}
function bridge(b){
  const l=-5.813,r=.342,mid=(l+r)*.5,a=22.132,f=25.773
  const low=4.189,high=5.538
  if(b.level){
    // Rounded lip of the front screen and an overhanging angled visor.
    b.box(mid,low-.329,-(f+a)*.5,r-l,.657,f-a,red,'linkPaint')
    b.box(mid,high+.099,-(f+a)*.5,r-l+.547,.198,f-a+1.177,lip,'linkPaint')
    b.box(saloonX,5.941,-a,8.712,1.039,.211,red,'linkPaint')
    b.box(saloonX,7.381,-a,8.712,1.932,.184,oxide,'linkPaint')
    b.face('linkPaint',red,p(r+.271,28.493,1.913),p(l-.271,28.493,1.913),
      p(l-.271,f,low),p(r+.271,f,low))
    // Deep side cheeks tie the overhanging bridge apron back to
    // the sloping saloon braces, above the car roofs on either side.
    for(const [x,wing,k] of [[l-.271,portWall,-1],[r+.271,saloonWall,1]]){
      b.face('linkPaint',red,p(x,28.493,1.913),p(x,25.773,4.189),
        p(wing,23.215,4.143),p(wing,26.281,1.913))
      b.face('linkPaint',oxide,p(x,28.493,1.913),p(wing,26.281,1.913),
        p(wing,23.413,2.763),p(x,24.596,2.763))
      b.line(...p(x,28.431,1.929),...p(wing,26.274,1.929),.104,.137,lip,'linkPaint')
      b.line(...p(wing,26.274,1.929),...p(wing,23.453,2.853),.144,.123,red,'linkPaint')
      b.box(x+k*.136,4.261,-25.654,.529,.091,.422,iron,'marine')
      b.box(x+k*.241,4.084,-25.612,.301,.283,.268,dark)
    }
    b.face('linkPaint',oxide,p(l-.276,28.491,1.909),p(r+.276,28.491,1.909),
      p(r+.276,23.436,2.758),p(l-.276,23.436,2.758))
    b.box(mid,1.942,-28.497,6.763,.072,.092,oxide,'linkPaint')
    b.box(mid,low-.026,-25.779,6.384,.089,.128,dark)
    b.box(mid,high+.021,-26.198,6.977,.079,.138,dark)
    const side=(x,s)=>{
      const u=x+s*.347
      b.face('ferryGlass',glass,p(x,23.221,low),p(x,f,low),p(u,f+.396,high),p(u,23.221,high))
      b.face('linkPaint',red,p(x,21.61,low-.319),p(x,23.221,low),p(u,23.221,high),p(u,21.83,high))
      b.line(...p(x,f,low),...p(u,f+.396,high),.074,.077,dark)
    }
    side(l,-1);side(r,1)
    for(let i=0;i<6;i++){
      const q=t=>p(l+(r-l)*t,f,low)
      const t=k=>p(l-.347+(r-l+.694)*k,f+.396,high)
      b.face('ferryGlass',glass,q(i/6),q((i+1)/6),t((i+1)/6),t(i/6))
      b.line(...q(i/6),...t(i/6),.078,.079,dark)
    }
    // Broad sloping screen ahead of the observation deck.
    for(const [s,x] of [[-1,-7.025],[1,1.65]]){
      b.face('linkPaint',red,p(x,21.921,5.61),p(x,25.643,5.61),p(x,22.018,8.111),p(x,21.925,8.111))
      b.box(x,5.67,-23.621,.191,.232,3.771,lip,'linkPaint')
    }
    b.face('linkPaint',lip,p(1.642,25.733,5.709),p(-7.023,25.733,5.709),
      p(-7.023,22.134,8.191),p(1.642,22.134,8.191))
    for(const x of [-3.754,-1.792]){
      b.face('marine',glass,p(x+.866,24.521,6.574),p(x-.866,24.521,6.574),
        p(x-.866,22.926,7.684),p(x+.866,22.926,7.684))
    }
    return
  }
  // Wiper gear and drip rails sit proud of the windscreen.
  for(let i=0;i<6;i++){
    const x=l+(r-l)*(i+.532)/6
    const at=(dx,y)=>p(x+dx+(x-mid)*.111*(y-low)/(high-low),f+.042+.294*(y-low),y)
    bar(b,at(.163,4.247),at(-.067,4.903),.016,dark)
    bar(b,at(-.119,4.456),at(-.053,5.211),.019,0x171c1d)
  }
  for(const x of [-4.713,-.819]){
    b.box(x,3.758,-26.33,.168,.087,.17,dark)
    bar(b,p(x,26.321,3.78),p(x,26.518,3.859),.022,steel)
    b.box(x,3.842,-26.521,.164,.151,.061,iron)
  }
  for(const x of [-4.23,-2.69,-1.15]){
    b.box(x,4.346,-25.249,1.413,.451,.692,dark)
    b.box(x,4.735,-25.173,.504,.339,.103,0x22333d)
  }
  // Bridge name faces out across the car deck on the raked panel.
  b.face('linkSigns',white,p(-.762,27.677,2.627),p(-4.946,27.677,2.627),
    p(-4.946,26.874,3.311),p(-.762,26.874,3.311),[.004,.878,.996,.878,.996,.997,.004,.997])
  plate(b,6,-3.583,-21.989,-2.075,-21.989,6.831,.34)
}

function salon(b){
  if(b.level)return
  // Satin headlining in bays under the weather deck. Narrow return
  // air grilles flank the two existing rows of light fittings.
  for(let i=0;i<8;i++){
    const d=6.452+i*2.215
    for(let k=0;k<4;k++){
      const u=saloonX+(k-1.5)*2.149
      b.box(u,y2-.123,-d,2.135,.014,2.201,k%3?0xc8c9c1:0xcecfc7)
    }
    for(const s of [-1,1]){
      const u=saloonX+s*3.723
      b.box(u,y2-.137,-d,.168,.023,1.042,iron)
      for(const x of [-.049,0,.049])b.box(u+x,y2-.152,-d,.022,.011,.949,dark)
    }
  }
  for(const u of [saloonX-4.189,saloonX+4.189])
    b.box(u,y2-.222,-14.235,.17,.185,17.652,white)
  for(const d of roomLights)for(const s of [-1,1]){
    const x=saloonX+s*.943
    b.box(x,y2-.134,-d,.169,.035,1.514,iron)
    b.box(x,y2-.153,-d,.104,.024,1.361,0xf4e8d2,'archLantern')
  }
  for(const d of loungeRows)for(const u of booths){
    // Opposing benches share a table. Keep the entire centre aisle open.
    b.box(u,y1+.722,-d,1.864,.068,.638,timber)
    b.box(u,y1+.775,-d,1.838,.041,.631,0xd5b994)
    for(const s of [-1,1]){
      const z=d+.792*s
      bar(b,p(u+s*.68,d,y1),p(u+s*.68,d,y1+.714),.042,iron)
      b.box(u,y1+.236,-z,1.764,.428,.434,0x42494b)
      b.box(u,y1+.451,-z,1.799,.151,.506,blue)
      b.box(u,y1+.726,-z-s*.212,1.842,.684,.132,0x2d4552)
      b.box(u,y1+1.073,-z-s*.211,1.868,.069,.141,0x7f8885,'marine')
      for(const t of [-1,1]){
        b.box(u+t*.456,y1+.762,-z-s*.14,.885,.623,.091,blue)
        b.box(u+t*.456,y1+.947,-z-s*.078,.672,.124,.042,0x4e7883)
      }
    }
  }
  // A small café counter is recessed into the forward port corner.
  b.box(-5.829,y1+.527,-21.173,2.193,1.052,3.024,0x2c393c)
  b.box(-5.816,y1+1.071,-21.197,2.284,.102,3.123,0xd3d3c4)
  for(let i=0;i<11;i++)b.box(-4.701,y1+.571,-(19.842+i*.265),.057,.774,.152,timber)
  b.box(-5.247,y1+1.457,-21.704,.671,.663,.813,iron,'marine')
  b.box(-5.031,y1+1.493,-21.704,.415,.312,.794,dark)
  for(let j=0;j<4;j++){
    const x=-5.186,d=20.041+j*.221
    bar(b,p(x,d,y1+1.129),p(x,d,y1+1.311+j*.058),.071,white)
    bar(b,p(x,d,y1+1.311+j*.058),p(x,d,y1+1.335+j*.058),.072,dark)
  }
  sign(b,6,-4.705,20.047,-4.705,21.736,y1+1.984,.457)
  b.box(-4.758,y1+2.223,-20.894,.091,.478,1.723,dark)
  plate(b,3,-5.988,-19.538,-4.927,-19.538,y1+.699,.238)
}
function weatherDeck(b){
  const roof=y2+2.491
  if(b.level){
    b.box(saloonX,roof,-14.115,8.872,.216,16.347,white,'marine')
    for(const s of [-1,1]){
      const x=saloonX+s*4.276
      b.box(x,roof+.116,-14.097,.117,.083,16.328,steel,'marine')
      for(let i=0;i<=4;i++){
        const d=6.164+3.934*i
        bar(b,p(x,d,y2),p(x,d,roof),.051,steel)
      }
    }
  }else{
    for(const d of roofLights){
      b.box(saloonX,roof-.116,-d,8.722,.083,.152,steel,'marine')
      for(const s of [-1,1]){
        const x=saloonX+s*.944
        b.box(x,y2+2.354,-d,.173,.062,1.188,iron)
        b.box(x,y2+2.328,-d,.124,.041,1.091,0xf1ead4,'archLantern')
      }
    }
    for(const u of benches)for(const d of topRows){
      const s=u<0?-1:1
      for(const k of [-1,1]){
        b.box(u,y2+.249,-d+k*.893,.448,.474,.077,iron,'marine')
        b.box(u,y2+.041,-d+k*.893,.548,.063,.184,0x585e61)
      }
      for(const k of [-1,0,1]){
        b.box(u+k*.157,y2+.49,-d,.141,.076,2.387,timber,'marine')
        b.box(u+s*.237,y2+.837+k*.156,-d,.071,.131,2.361,timber,'marine')
      }
      for(const k of [-1,1])
        bar(b,p(u+s*.18,d+k*.899,y2+.282),p(u+s*.249,d+k*.899,y2+1.079),.038,iron)
    }
    // Life rings mounted outside the opening of the aft staircase.
    for(const x of [1.22,-4.238]){
      const point=t=>p(x+.307*Math.cos(t),.717,y2+.643+.307*Math.sin(t))
      for(let i=0;i<24;i++){
        bar(b,point(i*Math.PI/12),point((i+1)*Math.PI/12),.071,i%6<2?white:0xec5627)
      }
      b.box(x,y2+.631,-.629,.386,.433,.057,0x7a8482,'marine')
      plate(b,7,x+.293,-.739,x-.293,-.739,y2+.554,.143)
    }
  }
}
function rig(b){
  if(!b.level){
    // Compass bearings and the offset mast match the navigation lenses.
    for(const [u,d,y,colour] of seawayNavigation){
      const c=colour==='red'?0xbe1f1c:colour==='green'?0x14735f:0xf9f4de
      bar(b,p(u,d,y-.11),p(u,d,y+.11),.09,c)
      bar(b,p(u,d,y+.112),p(u,d,y+.164),.108,dark)
      bar(b,p(u,d,y-.174),p(u,d,y-.114),.111,dark)
    }
    for(const x of [-2.716,-.858]){
      bar(b,p(x,22.846,7.627),p(x,23.832,10.243),.038,red)
      bar(b,p(x,22.262,7.851),p(x,23.947,9.929),.031,red)
    }
    for(const d of [8.889,18.71]){
      for(const s of [-1,1]){
        const x=saloonX+s*3.624
        b.box(x,8.283,-d,.519,.166,1.325,0x9ca4a3,'marine')
        for(let i=0;i<5;i++)b.box(x,8.367,-d-.456+i*.225,.429,.027,.064,dark)
      }
    }
    return
  }
  bar(b,p(-.858,24.183,6.882),p(-.858,24.183,11.26),.067,red)
  bar(b,p(.692,23.388,6.762),p(-.858,24.183,10.263),.061,lip)
  for(const y of [8.712,9.558,10.217])bar(b,p(-1.989,24.183,y),p(.174,24.183,y),.038,oxide)
  bar(b,p(-.858,24.183,10.889),p(-.858,24.183,12.023),.027,dark)
  bar(b,p(-2.311,.694,y2),p(-2.311,.694,6.849),.034,iron)
  bar(b,p(-4.926,8.412,8.022),p(-4.926,8.412,9.063),.056,iron)
  bar(b,p(-4.926,8.412,8.974),p(-4.926,8.412,9.322),.201,white)
  b.box(-2.756,9.167,-22.286,1.34,.147,.344,white)
  bar(b,p(-2.756,22.286,8.166),p(-2.756,22.286,9.168),.062,iron)
  for(const x of [-5.944,.464]){
    b.box(x,5.935,-25.192,.342,.41,.497,red,'linkPaint')
    b.box(x,5.962,-25.243,.362,.17,.35,dark)
  }
}

export function upperWorks(b){
  decks(b)
  for(const s of [-1,1])sideWindows(b,s)
  partitions(b)
  bridge(b)
  salon(b)
  weatherDeck(b)
  rig(b)
}
