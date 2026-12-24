// The same sections produce the packed skyline and the close-up solids.
// The narrowest components are fitted to ground photographs. Rosters,
// reliefs, dedications and figurative sculpture are deliberately omitted.
import {monumentSites,monumentPoint,apronRise,hangingLamps} from './monument-sites.js'

const pi=Math.PI,tau=pi*2
const grey=0x979693,granite=0xbab9b4,cut=0xc8c7c1,shadow=0x777778
const bronze=0x73594b,iron=0x424447,cream=0xdddcd2,silver=0xbdbec1
const colours={beacon:0xc1c2bc,howick:0xbab8b4,drury:0xb29c8e,waiuku:0xada298}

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

const builders={lamps,beacon,howick,manurewa,clevedon,drury,waiuku}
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
