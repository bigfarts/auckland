// The same sections produce the packed skyline and the close-up solids.
// The narrowest components are fitted to ground photographs. Rosters,
// portraits and unverified inscriptions are omitted.
import {albertPark} from './streetscape-artillery.js'
import {scoriaGate} from './streetscape-scoria-gate.js'
import {northcote} from './streetscape-loggia.js'
import {monumentSites,monumentPoint,apronRise,hangingLamps} from './monument-sites.js'

const pi=Math.PI,tau=pi*2
const grey=0x979693,granite=0xbab9b4,cut=0xc8c7c1,shadow=0x777778
const bronze=0x73594b,iron=0x424447,cream=0xdddcd2,silver=0xbdbec1
const colours={nixon:0x746f66,beacon:0xc1c2bc,howick:0xbab8b4,drury:0xb29c8e,waiuku:0xada298}

// Sections are [height, distance to flat, face colour, optional finish].
// Two rings at one elevation form a real ledge, including the underside
// of a projecting capital. A final zero radius closes a pyramid or lid.
function section(b,m,rings,n=4,finish='ashlar'){
  const point=(y,w,i)=>{
    const t=(2*i-1)*pi/n,d=w/Math.cos(pi/n)
    return monumentPoint(m,d*Math.sin(t),y,d*Math.cos(t))
  }
  for(let j=1;j<rings.length;j++){
    const [h,w]=rings[j-1],[y,r,tint,material=finish]=rings[j]
    const ao=h===y?[1,1,.74,.74]:[.82,.82,1,1]
    for(let i=0;i<n;i++)
      b.face(material,tint,point(h,w,i),point(h,w,i+1),point(y,r,i+1),r?point(y,r,i):null,null,ao)
  }
}

function steps(b,m){
  const stone=colours[m.kind],n=m.sides??4
  let h=-.412
  const rings=[]
  if(m.apron){
    const y=apronRise(m,m.apron)
    rings.push([h,m.apron],[y,m.apron,grey,'aggregate'],[0,m.steps[0][0],0x827f79,'aggregate'])
    h=0
  }
  for(const [r,y] of m.steps){
    if(h!==0)rings.push([h,r,stone])
    if(b.level<2)rings.push([y-.012,r,stone],[y,r-.012,cut])
    else rings.push([y,r,stone])
    h=y
  }
  rings.push([h,0,stone])
  section(b,m,rings,n)
  // Fine joints between the individual tread blocks.
  if(!b.level&&m.kind!=='waiuku')b.at(m.x,m.y,m.z,m.yaw,()=>{
    for(const [w,y] of m.steps){
      if(w<1.1)continue
      for(let j=0;j<n;j++)b.at(0,0,0,j*tau/n,()=>{
        const a=w*Math.tan(pi/n)
        for(const sign of [-1,1]){
          const u=a*sign*.538
          b.box(u,y-.075,w,.006,.121,.005,shadow,'kerb')
        }
      })
    }
  })
}

function globe(b,m,r,colour,finish){
  const n=b.level===3?6:b.level?10:22,rows=n/2
  const point=(i,j)=>{
    const a=tau*i/n,t=pi*(j/rows-.5)
    const x=Math.cos(t)*Math.sin(a),y=Math.sin(t),z=Math.cos(t)*Math.cos(a)
    return {p:[m.x+r*x,m.y+m.top+r*(y-1),m.z+r*z],normal:{x,y,z}}
  }
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const a=point(i,j),e=point(i+1,j),f=point(i+1,j+1),g=point(i,j+1)
    const q=!j?[a,f,g]:j===rows-1?[a,e,f]:[a,e,f,g]
    b.face(finish,colour,q[0].p,q[1].p,q[2].p,q[3]?.p,null,null,q.map(s=>s.normal))
  }
}

// A shallow plate with corner studs. The engraving is omitted.
function plate(b,y,d,w,h,tint,fixings=false){
  b.box(0,y,d,w,h,.016,tint,'metal',.87)
  if(!b.level&&fixings)
    for(const s of [-1,1])for(const t of [-1,1])
      b.pipe([s*(w*.5-.027),y+t*(h*.5-.028),d+.006],
        [s*(w*.5-.027),y+t*(h*.5-.028),d+.015],.008,0xa78f70,'metal',.006,6)
}

function beacon(b,m){
  section(b,m,[
    [.619,m.foot],[1.427,.392,granite],[1.427,.436,shadow],[1.486,.437,cut],
    [1.506,.48,grey],[1.593,.48,granite],[1.618,.558,grey],
    [1.652,.558,cut],[1.77,.266,granite],[3.836,.214,granite],
    [3.922,.307,grey],[3.948,.307,cut],[3.992,.162,grey],[3.992,0,granite]
  ])
  const dark=0x454445
  section(b,m,[[3.988,.187],[4.041,.168,dark],[4.073,.081,iron],[4.142,.078,iron],
    [4.162,.085,dark],[4.19,.079,iron],[4.19,0,iron]],b.level?8:14,'metal')
  // The restored ironwork has four interlaced, inward-tapering bars.
  // The 500 mm red glass orb was reinstated in 2022.
  const count=b.level===3?4:b.level?14:34
  for(let i=0;i<4;i++){
    const at=t=>{
      const u=Math.max(0,Math.min(1,(t-.115)/.805))
      const angle=i*pi*.5+u*pi*1.42
      const r=.052+.068*Math.sin(Math.min(1,t*8)*pi*.5)-.078*t*t
      return monumentPoint(m,Math.sin(angle)*r,4.15+t*1.033,Math.cos(angle)*r)
    }
    for(let j=0;j<count;j++){
      const a=at(j/count),c=at((j+1)/count),w=b.level?.031:.019
      if(b.level===3)b.line(...a,...c,.043,.043,dark)
      else b.pipe(a,c,w,iron,'metal',w*.96,b.level?5:8,false)
    }
  }
  section(b,m,[[5.148,.064],[5.204,.076,dark],[5.249,.061,iron],[5.296,.068,dark],
    [5.343,.091,iron],[5.375,.138,dark],[5.402,.138,iron],[5.402,0,dark]],b.level?8:16,'metal')
  globe(b,m,.25,0xa40a24,'archBeacon')
  if(b.level<2)for(const sign of [-1,1])b.at(m.x,m.y,m.z,m.yaw+sign*pi/2,()=>{
    b.at(0,2.586,.25,0,()=>plate(b,0,0,.315,1.379,0x85725b,true),-.025)
    b.at(0,1.007,.438,0,()=>plate(b,0,0,.488,.545,bronze,true),-.087)
  })
}

function howick(b,m){
  const deep=0x69696b,body=0x898889
  section(b,m,[
    [.745,m.foot],[.836,.565,body],[.893,.489,grey],[.942,.489,body],
    [.995,.451,grey],[1.302,.451,deep],[1.395,.374,body],[2.223,.34,body],
    [2.252,.369,shadow],[2.278,.369,deep],[2.364,.457,grey],
    [2.431,.457,body],[2.554,.315,grey],[2.59,.305,shadow],
    [2.68,.302,body],[2.725,.272,grey],[2.753,.272,body],
    [m.top-.097,.14,body],[m.top,0,grey]
  ])
  if(b.level<2)for(const sign of [-1,1])b.at(m.x,m.y,m.z,m.yaw+sign*pi/2,()=>{
    plate(b,1.142,.454,.228,.141,0x554439,true)
  })
}

function manurewa(b,m){
  const stone=0xb8b6b4,marble=0xbdbec2
  section(b,m,[
    [-.32,1.212],[.317,1.212,grey],[.337,1.179,shadow],[.377,1.179,shadow],
    [.377,m.foot,grey],[.489,m.foot,stone],[.489,.736,stone],
    [.773,.736,grey],[.773,.566,stone],[.907,.566,stone],
    [.907,.429,cut],[1.295,.429,marble],[1.358,.364,cut],
    [1.465,.364,marble],[1.504,.35,grey],[2.098,.314,marble],
    [2.16,.244,cut],[2.386,.224,silver],[2.421,.194,grey],
    [m.top-.122,.108,marble],[m.top,0,cut]
  ])
}

function waiuku(b,m){
  section(b,m,[
    [.861,m.foot],[1.471,m.foot,0xaaa9ab],[1.471,.44,cut],
    [1.742,.44,silver],[1.79,.343,cut],[2.792,.3,silver],
    [2.822,.209,cut],[m.top-.055,.103,silver],[m.top,0,cream]
  ])
  if(b.level<2)for(let i=0;i<4;i++)b.at(m.x,m.y,m.z,m.yaw+i*pi*.5,()=>{
    b.at(0,2.288,.323,0,()=>{
      for(const s of [-1,1]){
        b.box(.248*s,0,0,.011,.862,.006,shadow,'kerb')
        b.box(0,.429*s,0,.502,.012,.006,shadow,'kerb')
      }
    },-.043)
  })
}

// The Drury memorial is classified as an obelisk in several inventories.
// Ground photographs show a ball, a curved pediment and four turned posts.
function drury(b,m){
  const base=0xb89e8c,stone=0x777477,crown=0x6b696f
  section(b,m,[
    [.153,m.foot],[.713,m.foot,base],[.713,.433,base],[1.049,.433,stone],
    [1.109,.37,grey],[1.138,.37,crown],[1.138,.347,stone],
    [1.23,.347,grey],[1.29,.32,stone],[1.502,.278,stone],[1.502,.198,grey],
    [2.318,.198,stone],[2.318,.284,shadow],[2.348,.304,stone],[2.491,.304,crown],
    [2.503,.342,shadow],[2.621,.342,stone],[2.697,.178,stone],[2.726,0,stone]
  ])
  section(b,m,[[2.671,.192],[2.758,.192,stone],[2.758,.148,grey],[2.821,.148,crown],
    [2.864,.105,stone],[2.911,.105,stone],[2.911,0,grey]])
  globe(b,m,.357,0x696565,'ashlar')
  if(b.level===3)return
  for(const x of [-.201,.201])for(const z of [-.201,.201]){
    const [u,y,v]=monumentPoint(m,x,0,z)
    const axis={...m,x:u,y,z:v}
    const rings=b.level?[[1.501,.075],[1.569,.075,stone],[1.612,.055,grey],[2.218,.055,stone],
      [2.267,.074,grey],[2.321,.074,stone]]:[
      [1.501,.081],[1.552,.081,stone],[1.571,.074,grey],[1.594,.064,shadow],
      [1.616,.068,grey],[1.633,.054,crown],[1.899,.055,stone],[1.914,.07,grey],
      [1.928,.07,stone],[1.937,.057,shadow],[2.192,.052,stone],
      [2.204,.064,grey],[2.224,.064,crown],[2.258,.076,grey],[2.276,.083,stone],
      [2.296,.085,grey],[2.322,.076,crown]
    ]
    section(b,axis,rings,b.level?6:12)
  }
  if(b.level<2)for(let i=0;i<4;i++)b.at(m.x,m.y,m.z,m.yaw+i*pi*.5,()=>{
    b.box(0,1.919,.198,.277,.749,.009,cream,'kerb')
    for(const x of [-.193,.193])b.pipe([x,2.433,.301],[x,2.433,.326],.041,grey,'ashlar',.033,8)
    if(i===1)b.box(0,.918,.435,.826,.245,.008,cream,'kerb')
  })
}

// Oval end walls on Clevedon's island, with basalt courses below a
// poured cap. The 1952 stone is a separate obstruction to the north.
function terrace(b,m){
  const half=b.level>1?6:16,points=[]
  for(let end=0;end<2;end++)for(let i=0;i<=half;i++){
    const a=pi*(end+i/half-.5)
    const u=Math.sin(a)*m.foot,v=Math.cos(a)*m.foot+(end?m.from:m.to)
    points.push([Math.abs(u)<.001?0:u,v])
  }
  const stone=0x625e5b
  for(let i=0;i<points.length;i++){
    const [u,v]=points[i],[p,q]=points[(i+1)%points.length]
    const f=(t,y)=>monumentPoint(m,u+t*(p-u),y,v+t*(q-v))
    b.face('aggregate',0xaaa298,f(0,.604),f(1,.604),monumentPoint(m,0,.604,0))
    b.face('basaltWall',0x9c938a,f(0,-.264),f(1,-.264),f(1,.604),f(0,.604))
    if(b.level<2){
      // Each stretcher follows the curved face. Keep a mortar joint
      // between the natural dark rock and the coping.
      const span=Math.hypot(p-u,q-v)
      const face=(t,h)=>monumentPoint(m,u+(p-u)*t-(q-v)*.014/span,h,v+(q-v)*t+(p-u)*.014/span)
      for(let j=0;j<3;j++){
        const a=.009/span,k=j*.195
        const high=k+.181,low=j?k:-.146
        b.face('basaltWall',i%3===j?0x595959:stone,face(a,low),face(1-a,low),face(1-a,high),face(a,high))
      }
    }
  }
  if(b.level===3)return
  const {u,v,w,d}=m.tablet
  b.at(m.x,m.y,m.z,m.yaw,()=>{
    b.box(u,-.017,v,2*w,.415,2*d,grey,'ashlar',.53)
    b.box(u,.523,v,w*1.646,.682,d*1.482,granite,'ashlar',.78)
    b.box(u,.846,v,w*1.6,.094,d*1.326,cut,'ashlar')
  })
}
function clevedon(b,m){
  terrace(b,m)
  section(b,m,[
    [.604,.653],[.647,.653,cut],[.647,.56,granite],[.996,.56,granite],
    [1.024,.536,cut],[1.024,.457,grey],[1.318,.457,granite],
    [1.361,.389,cut],[2.194,.389,grey],[2.222,.402,shadow],[2.304,.468,cut],
    [2.411,.468,granite],[2.509,.294,cut],[2.548,.275,grey],[2.747,.275,granite],
    [2.785,.214,grey],[4.497,.214,granite],[4.523,.225,shadow],[4.642,.285,cut],
    [4.716,.285,granite],[4.792,.157,cut],[4.809,0,grey]
  ])
  // Only the section and irregular silhouette of the draped urn.
  section(b,m,[[4.788,.134],[4.909,.112,cut],[5.091,.143,granite],
    [5.254,.141,cut],[5.292,.094,granite],[m.top,.041,cut],[m.top,0,cream]],b.level?7:12)
}

// Three Lamps, Ponsonby. The tall standard is centred between the three
// opal lanterns. The ground views show
// two levels of triangular stays with curled ends and a separate finial.
function lamps(b,m){
  const dark=0x282f30,cast=0x393f3e,lip=0x4d5551
  const simple=b.level>1
  section(b,m,[
    [-.275,m.foot],[.183,m.foot,cast],[.263,.169,lip],[.724,.154,dark],
    [.834,.119,cast],[.876,.129,lip],[.943,.097,dark],
    [8.643,.079,cast],[8.687,.105,lip],[8.747,.079,dark],
    [10.584,.076,cast],[10.641,.117,lip],[10.733,.09,dark],[10.796,.045,cast],
    [10.868,.049,lip],[m.top,0,dark]
  ],simple?6:12,'metal')
  for(const [x,z,yaw] of hangingLamps){
    const at=(d,h)=>[m.x+Math.sin(yaw)*d,m.y+h,m.z+Math.cos(yaw)*d]
    const width=simple?.067:.037
    const bar=(a,h,c,k,w=width)=>b.line(...at(a,h),...at(c,k),w,w,cast,'metal')
    bar(0,9.697,1.179,9.819,simple?.083:.046)
    bar(m.reach,9.978,m.reach,9.039)
    bar(.049,10.443,.828,9.789)
    if(!simple){
      bar(.077,10.191,.631,9.735,.022)
      bar(.091,9.674,.616,9.157,.026)
      // Curves in the radial plane, in metres from the post.
      const curl=(u,y,r,phase,sense=1)=>{
        const n=b.level?6:12
        let p=at(u+r*Math.sin(phase),y+r*Math.cos(phase))
        for(let j=1;j<=n;j++){
          const angle=phase+5.584*j/n*sense,w=r*(1-.721*j/n)
          const q=at(u+w*Math.sin(angle),y+w*Math.cos(angle))
          b.pipe(p,q,.013,cast,'metal',.013,4,false)
          p=q
        }
      }
      curl(.223,9.851,.131,pi,-1)
      curl(.708,9.894,.124,pi,1)
      curl(.868,9.697,.102,0)
      curl(.436,9.569,.174,0,-1)
      curl(.172,10.483,.094,pi*1.5)
    }
    const light={...m,x,z,c:Math.cos(yaw),s:Math.sin(yaw)}
    const l=m.lens
    section(b,light,[
      [l-.281,.104],[l-.247,.116,dark],[l+.228,.208,0xc5c0ad,'archLantern'],
      [l+.246,.246,cast],[l+.287,.244,dark],[l+.375,.168,cast],
      [l+.431,.081,cast],[l+.487,.084,lip],[l+.511,0,dark]
    ],6,'metal')
    for(let i=0;i<6;i++){
      const rim=k=>{
        const phi=(2*k-1)*pi/6
        return monumentPoint(light,.12*Math.sin(phi),l-.281,.12*Math.cos(phi))
      }
      b.face('metal',dark,[x,m.y+l-.281,z],rim(i+1),rim(i))
    }
    if(!simple){
      for(let i=0;i<6;i++){
        const phi=(2*i-1)*pi/6
        const p=(r,y)=>monumentPoint(light,Math.sin(phi)*r,y,Math.cos(phi)*r)
        b.line(...p(.129,l-.257),...p(.257,l+.261),.026,.03,dark,'metal')
      }
      // Narrow curved hanger between the hood and the iron drop.
      let last=at(m.reach-.108,l+.387)
      for(let i=0;i<=8;i++){
        const a=i*pi/8
        const next=at(m.reach-.108*Math.cos(a),l+.529+Math.sin(a)*.139)
        b.pipe(last,next,.012,cast,'metal',.012,5,false)
        last=next
      }
      b.pipe(last,at(m.reach+.108,l+.387),.012,cast,'metal',.012,5,false)
    }
  }
}

// Two detached granite seats flank Waikumete's obelisk. The tops are
// level. Their exposed heights change substantially around the slope.
function crescents(b,m){
  const n=b.level===3?12:b.level?24:48
  for(const side of [-1,1]){
    const point=(i,r,h)=>{
      const a=m.arc*(2*i/n-1)
      return monumentPoint(m,side*r*Math.sin(a),h,side*r*Math.cos(a))
    }
    const {inner,outer}=m
    const stone=0xb5b4b1
    const face=(t,...p)=>b.face('ashlar',t,...p,null,[.68,.68,1,1])
    for(const [l,r,base,top,col] of [
      [inner+.045,outer-.045,-.612,.582,stone],
      [inner,outer,.582,.653,0xaaa8a6]
    ]){
      for(let i=0;i<n;i++){
        const j=i+1
        face(col,point(i,r,base),point(j,r,base),point(j,r,top),point(i,r,top))
        face(col,point(j,l,base),point(i,l,base),point(i,l,top),point(j,l,top))
        if(r===outer)b.face('ashlar',stone,point(i,r,top),point(j,r,top),point(j,l,top),point(i,l,top))
      }
      face(col,point(0,l,base),point(0,r,base),point(0,r,top),point(0,l,top))
      face(col,point(n,r,base),point(n,l,base),point(n,l,top),point(n,r,top))
    }
    if(b.level<2)for(let i=1;i<n;i+=2){
      const a=point(i,inner,.652),c=point(i,outer,.652)
      b.line(...a,...c,.005,.008,shadow,'kerb')
    }
  }
}
function waikumete(b,m){
  const granite=0x737376,shaft=0x88888a
  section(b,m,[
    [-.462,m.foot],[.62,2.351,cut],[.655,2.336,cream],[.655,1.263,cut],
    [1.003,1.263,cut],[1.003,1.313,grey],[1.084,1.313,cream],
    [1.084,.798,cut],[1.911,.798,granite],[2.018,.708,shaft],[2.052,.564,grey],
    [3.413,.544,granite],[3.457,.593,shadow],[3.552,.593,shaft],
    [3.678,.44,grey],[m.top-.132,.252,shaft],[m.top,0,grey]
  ])
  if(b.level<2)for(const sign of [-1,1])b.at(m.x,m.y,m.z,m.yaw+sign*pi*.5,()=>{
    b.at(0,2.738,.555,0,()=>plate(b,0,0,.784,1.092,0xd5d0c2,true),-.015)
  })
  crescents(b,m)
}

function warkworth(b,m){
  const body=0x757675,slab=0xbcbab5
  section(b,m,[
    [-.365,m.foot],[.528,1.232,slab],[.754,.491,cut],[1.007,.491,body],
    [1.029,.458,shadow],[1.115,.384,grey],[2.014,.342,body],
    [2.073,.394,shadow],[2.152,.433,grey],[2.168,.468,shadow],
    [2.231,.468,body],[2.231,.319,grey],[2.373,.319,body],
    [2.438,.233,grey],[3.017,.195,body],[3.067,.228,shadow],
    [3.166,.228,grey],[3.213,.182,grey],[m.top-.11,.108,body],[m.top,0,grey]
  ])
  if(b.level<2)for(const sign of [-1,1])b.at(m.x,m.y,m.z,m.yaw+sign*pi*.5,()=>{
    b.at(0,.642,.878,0,()=>b.box(0,0,0,.791,.016,.435,iron,'metal'),.296)
  })
}

function portAlbert(b,m){
  const stone=0x797979
  section(b,m,[
    [-.272,m.foot],[.329,m.foot,grey],[.329,.902,granite],
    [.748,.902,granite],[.748,.307,cut],[1.046,.307,stone],
    [1.046,.264,grey],[1.145,.264,stone],[1.651,.207,stone],
    [1.686,.151,grey],[1.862,.151,stone],[1.893,.119,grey],
    [m.top-.048,.072,stone],[m.top,0,grey]
  ])
  // Four iron railings surround a raised plinth. Omit the reliefs,
  // lettering and scroll decoration. Keep the narrow bars at street level.
  if(b.level===3)return
  const fence=0x393837
  b.at(m.x,m.y,m.z,m.yaw,()=>{
    for(let side=0;side<4;side++)b.at(0,0,0,side*pi*.5,()=>{
      const d=1.155
      b.box(-d,.61,d,.033,.568,.033,fence,'metal')
      for(const y of [.371,.866])b.box(0,y,d,2*d,.023,.024,fence,'metal')
      for(let i=1;i<28;i++)b.box(d*(i/14-1),.619,d,.012,.518,.012,fence,'metal')
    })
  })
}

function wellsford(b,m){
  const rock=0x646365
  for(const sign of [-1,1]){
    const y0=sign<0?0:-m.fall
    const [x,y,z]=monumentPoint(m,sign*m.span,y0,0)
    const pier={...m,x,y,z}
    section(b,pier,[
      [-.257,m.foot],[m.top-.162,m.foot,rock],[m.top-.162,.609,shadow],
      [m.top-.045,.609,grey,'ashlar'],[m.top,.562,granite,'ashlar'],[m.top,0,grey,'ashlar']
    ],4,'basaltWall')
    if(b.level<3)b.at(x,y,z,m.yaw+pi,()=>{
      b.box(0,.685,.588,.475,.944,.025,0x38383a,'ashlar')
      b.box(0,1.614,.588,.505,.386,.025,0x535052,'metal')
    })
    const path=m.walls[sign<0?0:1]
    const [u,v,t]=path.at(-1)
    const [a,h,c]=monumentPoint(m,u,t,v)
    section(b,{...m,x:a,y:h,z:c},[
      [-.846,.313],[.591,.313,rock],[.591,.346,shadow],[.693,.346,granite,'ashlar'],[.693,0,cut,'ashlar']
    ],4,'basaltWall')
    for(let j=1;j<path.length;j++){
      const end=(i,d)=>monumentPoint(m,path[i][0],path[i][2]+d,path[i][1])
      b.line(...end(j-1,-.48),...end(j,-.48),.836,m.wing*2,rock,'basaltWall')
      b.line(...end(j-1,-.056),...end(j,-.056),.122,m.wing*2+.034,grey,'ashlar')
    }
  }
}

// Four short granite columns leave the middle of the Ōtāhuhu memorial
// open. Keep the gap in the panorama as well as the walking geometry.
function nixon(b,m){
  const slate=0x655a52,limestone=0xb8afa1,washed=0xcfc8b8,soot=0x726760
  const near=b.level<2
  const shaft=[
    [1.009,m.foot],[1.966,m.foot,limestone],[2.412,.787,washed],[3.641,.787,limestone],
    [4.123,.658,washed],[4.821,.552,limestone],[4.947,.536,limestone],
    [4.947,.581,shadow],[5.049,.581,washed],[5.049,0,limestone]
  ]
  section(b,m,shaft)
  for(const u of [-.378,.378])for(const v of [-.378,.378]){
    const [x,y,z]=monumentPoint(m,u,0,v)
    const col={...m,x,y,z}
    section(b,col,near?[
      [5.032,.205],[5.091,.205,shadow],[5.134,.183,granite],
      [5.151,.174,soot],[5.521,.174,0x615d5a],[5.537,.193,slate],
      [5.593,.193,granite],[5.593,.171,shadow],[5.827,.246,limestone],
      [5.863,.246,shadow],[5.922,.263,limestone],[5.98,.264,soot]
    ]:[[5.03,.181],[5.6,.181,0x605c57],[5.99,.248,limestone]],b.level===3?4:near?12:6)
    if(!b.level)for(let i=0;i<9;i++){
      const angle=i*tau/9
      const p=(r,h)=>monumentPoint(col,r*Math.sin(angle),h,r*Math.cos(angle))
      b.pipe(p(.167,5.578),p(.244,5.775),.023,0x9c8d78,'ashlar',.046,5,false)
    }
  }
  b.face('ashlar',shadow,...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>monumentPoint(m,u*.666,5.964,v*.666)))
  const lower=[[5.964,.666],[6.027,.712,soot],
    [6.088,.709,limestone],[6.126,.652,soot],[6.169,.605,granite],
    [6.828,.605,limestone],[6.886,.676,granite],[6.886,.748,soot],
    [6.944,.748,washed],[7.012,.779,soot],[7.088,.779,limestone],
    [7.416,.635,slate],[7.569,.592,soot]]
  // The lower courses are much darker than the worn limestone at
  // the foot and tip. Narrow reveals articulate the sloping arrises.
  const tower=[[8.062,.546,soot],[8.587,.496,0x635852],[9.072,.451,0x675c54],
    [9.548,.408,0x584f4b],[10.081,.363,0x574c48],[10.407,.334,slate],
    [10.985,.278,0x746860],[11.57,.229,0x8c7d72],[12.182,.166,0xa4998b]]
  for(const [h,w,t] of tower){
    lower.push([h,w,t])
    if(near)lower.push([h+.012,w-.006,0x4e4541],[h+.021,w-.001,0xa29484])
  }
  lower.push([12.251,.173,limestone],[12.251,.214,slate],[12.314,.204,granite],
    [12.337,.168,washed],[m.top-.093,.077,limestone],[m.top,0,washed])
  section(b,m,lower)
  if(b.level===3)return
  for(let i=0;i<4;i++)b.at(m.x,m.y,m.z,m.yaw+i*pi/2,()=>{
    // Blank arched metal tablets, recessed surrounds, masonry joints.
    const plaque=0x373537
    b.box(0,3.035,.795,1.213,.954,.023,soot,'ashlar')
    b.box(0,3.032,.814,1.138,.905,.025,washed,'ashlar')
    b.box(0,2.957,.829,1.017,.653,.021,plaque,'metal')
    const n=near?12:6
    const pt=(i,d)=>[-.51*Math.cos(pi*i/n),3.276+.181*Math.sin(pi*i/n),d]
    for(let j=0;j<n;j++){
      const a=pt(j,.841),e=pt(j+1,.841)
      b.face('metal',plaque,[a[0],3.269,.841],[e[0],3.269,.841],e,a)
      if(near)b.pipe(a,e,.017,0x92877b,'metal',.017,5,false)
    }
    if(i===1)b.box(0,1.618,.949,.291,.211,.023,plaque,'metal')
    if(!near)return
    for(const s of [-1,1]){
      b.box(s*.579,3.047,.834,.052,.981,.056,limestone,'ashlar')
      b.box(s*.868,1.509,.951,.009,.896,.008,shadow,'ashlar')
      b.box(s*.496,4.818,.588,.054,.178,.122,soot,'ashlar')
    }
    b.box(0,1.306,.944,1.884,.009,.008,shadow,'ashlar')
    for(let j=-1;j<=1;j++)b.box(j*.205,10.164,.365,.093,.11,.026,0x382f2b,'metal')
    // Small pointed gables at the four springing points of the spire.
    for(const sign of [-1,1])
      b.pipe([sign*.133,7.077,.765],[0,7.341,.688],.044,limestone,'ashlar',.037,7)
  })
  // Sloping foot tablet on the north side. The stone is split at
  // different angles in the recent views, so model two plain slabs.
  const [u,v,w,d]=m.marker
  const slab=(a,h,t,j)=>{
    const p=(i,y,f)=>monumentPoint(m,u+i*w,y,v+f*d)
    const l=p(-1,h,a),r=p(1,h,a),q=p(1,j,t),g=p(-1,j,t)
    b.face('ashlar',limestone,g,q,r,l)
    b.face('ashlar',soot,p(-1,-.1,t),p(1,-.1,t),q,g)
    b.face('ashlar',granite,p(-1,-.1,a),p(-1,-.1,t),g,l)
    b.face('ashlar',granite,p(1,-.1,t),p(1,-.1,a),r,q)
  }
  slab(-1,.861,-.27,.738)
  slab(-.27,.707,1,.087)
}

const builders={artillery:albertPark,onehunga:scoriaGate,epsom:scoriaGate,nixon,northcote,lamps,beacon,howick,manurewa,clevedon,drury,waiuku,waikumete,warkworth,portAlbert,wellsford}
function monument(b,m){
  if(m.steps.length)steps(b,m)
  builders[m.kind](b,m)
}
export function streetMonuments(b){
  for(const m of monumentSites)if(b.covers(m.x,m.z))monument(b,m)
}
export function distantMonuments(b,sites){
  for(const m of sites){
    b.cell(m.x,m.z)
    monument(b,m)
  }
}
