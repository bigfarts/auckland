// Outdoor salt-water basins. The two long curves and the short spa
// follow the air survey. All walking strips are real holes in the slab,
// with a continuous coping lip and edge wall facing the water.
import {ShapeUtils,Vector2} from '../../vendor/three/three.module.js'
import {shade} from '../mesh.js'
import {bathDeck,bathLevel,basins,bathUmbrellas,terraceBands,terraceCuts,terraceY,rearLip} from './architecture-public-baths-plan.js'

const white=0xe0e3dc,blue=0x1d89ba,navy=0x195881,steel=0xa4b1b4
const water=[1.787,1.79,1.81]
const tints=[0x0991bf,0x3eb3d3,0x2287ad]
function top(b,id,tint,outline,holes,y,uv){
  const path=ring=>ring.map(([x,z])=>new Vector2(x,z))
  const points=outline.concat(...holes)
  const pt=([x,z])=>[x,y(x,z),z]
  for(const tri of ShapeUtils.triangulateShape(path(outline),holes.map(path))){
    const a=points[tri[0]],p=points[tri[1]],q=points[tri[2]]
    const ccw=(p[0]-a[0])*(q[1]-a[1])>(p[1]-a[1])*(q[0]-a[0])
    const left=ccw?q:p,right=ccw?p:q
    b.face(id,tint,pt(a),pt(left),pt(right),null,[...uv(...a),...uv(...left),...uv(...right)])
  }
}
const deckUV=(u,v)=>[u*.421,v*.421]
function sunTerrace(b){
  for(const [a,d,k] of terraceBands){
    const pt=(side,i)=>[side?d:a,terraceY(k,side,i),terraceCuts[i]]
    for(let i=0;i<5;i++){
      const points=[pt(0,i),pt(0,i+1),pt(1,i+1),pt(1,i)]
      b.face('aggregate',k&&k<4?0xb9aa94:0xb19889,...points,points.flatMap(([x,y,z])=>deckUV(x,z)))
      if(k>0&&k<4){
        const lo=j=>[a,terraceY(k-1,1,j),terraceCuts[j]]
        b.face('kerb',0x9c8b78,lo(i),lo(i+1),pt(0,i+1),pt(0,i))
        if(i===2)b.line(a+.008,terraceY(k,0,i)+.004,terraceCuts[i],
          a+.008,terraceY(k,0,i+1)+.004,terraceCuts[i+1],.009,.043,0xc9b9a4,'kerb')
      }
      if(k===4)b.face('kerb',0x918778,pt(1,i),pt(1,i+1),[d,.267,terraceCuts[i+1]],[d,.267,terraceCuts[i]])
    }
    for(const j of [0,5]){
      const corners=[pt(0,j),pt(1,j),[d,-1.37,terraceCuts[j]],[a,-1.37,terraceCuts[j]]]
      if(j)corners.reverse()
      b.face('kerb',0x8d8479,...corners)
    }
  }
}
function slab(b){
  top(b,'aggregate',0xb19889,bathDeck,basins,bathLevel,deckUV)
  sunTerrace(b)
  // Join the footpath beneath the west return of the upper gallery.
  for(const [a,d] of [[59.36,64.475],[64.475,65.525]]){
    const panel=[[a,-6.286],[a,rearLip(a)],[d,rearLip(d)],[d,-6.286]]
    b.face('aggregate',0xb19889,...panel.map(([x,z])=>[x,bathLevel(x,z),z]),panel.flatMap(p=>deckUV(...p)))
  }
  for(const [i,ring] of basins.entries()){
    const uv=(x,z)=>[x-(i?96:0),z-.0076*x]
    top(b,'cityPool',tints[i],ring,[],()=>water[i],uv)
  }
  for(const [i,ring] of [bathDeck,...basins].entries()){
    for(let j=0;j<ring.length;j++){
      const [x,z]=ring[j],[u,v]=ring[(j+1)%ring.length]
      const t=bathLevel(x,z),h=bathLevel(u,v),span=Math.hypot(u-x,v-z)
      const ax=(u-x)/span,az=(v-z)/span
      const [a,d]=i?[.12,.12]:[-1.37,-1.37]
      const corners=[[x,a,z],[u,d,v],[u,h,v],[x,t,z]]
      // Outer skirt faces away from the complex. Pool lining faces in.
      if(!i)corners.reverse()
      b.face(i?'paint':'kerb',i?blue:0x918778,...corners,[0,0,span,0,span,h-d,0,t-a])
      if(!i)continue
      const lip=i===1&&j<15
      const width=lip?.379:.328
      const height=lip?.128:.043
      const colour=lip?0xd1e6e2:white
      b.at((x+u)*.5,(t+h)*.5,(z+v)*.5,Math.atan2(-az,ax),()=>{
        b.box(0,height*.5-.012,-width*.443,span+.057,height,width,colour,'kerb')
        b.box(0,(water[i-1]-(t+h)*.5+height)*.5-.079,.009,span+.027,(t+h)*.5-water[i-1]+height+.096,.037,lip?blue:navy,'paint')
        if(!b.level){
          const n=Math.ceil(span/.604)
          for(let k=1;k<n;k++)b.box((k/n-.5)*span,height-.0115,-width*.447,.006,.002,width*.981,0x879290,'metal')
        }
      },0,Math.atan2(h-t,span))
    }
  }
  // Drain beside the changing rooms and transverse expansion joints.
  if(b.level<2){
    for(let i=0;i<13;i++){
      const x=5.39+i*4.47
      b.box(x+2.233,1.898+.000017*x,-.061+.008*x,4.459,.009,.048,0x615752,'metal')
    }
    for(const x of [8,13.17,18.45,23.67,28.92,34.14,39.36,44.61,49.83,55.08,60.27]){
      const z=44.63+.008*x
      b.line(x,bathLevel(x,z)+.001,z,x,bathLevel(x,48.17)+.001,48.17,.002,.013,0x857769,'paint')
    }
  }
}

function lanes(b){
  const n=b.level?54:174
  // Each strung marker runs parallel to the air-survey lane stripe.
  for(let j=0;j<6;j++){
    const v=28.376+2.621*j
    const a=5.359-.008*v,d=64.351-.015*v
    const delta=(d-a)/n
    const tint=j===0||j===5?0x1973ac:0x539ec1
    for(let i=0;i<n;i++){
      const x=a+delta*(i+.5),z=v+.0076*x
      const end=x-a<4.886||d-x<4.873
      const flag=Math.floor(i*(b.level?2:1)/3)%2===0
      const colour=end?flag?0xb33327:white:flag?tint:0xe2e7da
      if(b.level){
        b.face('paint',colour,[x-delta*.5,1.818,z-.051],[x-delta*.5,1.818,z+.051],
          [x+delta*.5,1.818,z+.051],[x+delta*.5,1.818,z-.051])
      }else{
        const half=delta*.488,y=1.801+.005*Math.sin(x*5.936+v)
        b.pipe([x-half,y,z-.001],[x+half,y,z+.001],.047,colour,'metal',.047,5,false)
      }
    }
    for(const u of [a-.082,d+.089])b.box(u,1.87,v+.0076*u,.042,.185,.063,steel,'metal')
  }
  // Short projecting board at the western deep end.
  b.box(65.94,2.038,27.991,.577,.413,.657,0xb49c83,'kerb')
  b.box(64.881,2.249,27.991,4.177,.091,.571,0xd6e6df)
  for(let i=0;i<3;i++){
    const x=62.986+i*.194
    b.box(x,2.299,27.991,.061,.009,.569,0x30363d)
    for(const s of [-1,1])b.box(x,2.252,27.991+s*.286,.061,.094,.005,0x30363d)
  }
}

function ladder(b,x,z,yaw){
  b.at(x,0,z,yaw,()=>{
    for(const u of [-.32,.32]){
      const ring=i=>[u,2.446+.356*Math.sin(Math.PI*i/9),.356*Math.cos(Math.PI*i/9)]
      b.pipe([u,1.619,.356],ring(0),.026,steel,'metal',.026,8,false)
      b.pipe([u,1.85,-.356],ring(9),.026,steel,'metal',.026,8,false)
      b.pipe([u,2.011,-.356],[u,2.059,-.356],.072,steel,'metal',.051)
      for(let i=0;i<9;i++)b.pipe(ring(i),ring(i+1),.026,steel,'metal',.026,7,false)
    }
  })
}

function umbrella(b,x,z,r,tint,height=4.926,octagon=true){
  const count=octagon?8:6
  const hem=height-.681
  const tip=[x,height,z]
  const point=(t,y=hem,k=1)=>[x+k*r*Math.cos(t),y,z+k*r*Math.sin(t)]
  b.pipe([x,bathLevel(x,z)-.353,z],tip,.062,0x84898a,'metal',.041,7)
  for(let i=0;i<count;i++){
    const t=(i+.5)*Math.PI*2/count,u=t+Math.PI*2/count
    const a=point(t),d=point(u),col=shade(tint,.946+.036*(i%3))
    b.face('paint',col,tip,d,a)
    b.face('paint',shade(col,.656),tip,a,d)
    b.face('paint',shade(tint,.743),point(t,hem-.098),point(u,hem-.098),d,a)
    if(!b.level){
      b.pipe([x,height-.057,z],a,.018,0xd7d6cf,'metal',.012,5,false)
      b.pipe([x,hem+.055,z],point(t,height-.431,.583),.014,steel,'metal',.013,4,false)
    }
  }
  b.pipe([x,height-.021,z],[x,height+.105,z],.073,tint,'metal',.057,7)
}
function chairs(b){
  const colours=[0xd32723,0xf5cf37,0x2682b2,0xdee4d8,0xf5cf37,0x296bae]
  function lounger(x,z,yaw,i){
    const colour=colours[i%colours.length]
    b.at(x,bathLevel(x,z),z,yaw,()=>{
      b.line(0,.268,-1.011,0,.336,-.693,.076,.623,colour)
      b.line(0,.336,-.693,0,.393,.305,.076,.623,colour)
      b.line(0,.393,.305,0,.883,.957,.076,.623,colour)
      if(!b.level){
        const tone=shade(colour,.697)
        for(const p of [-.263,.263]){
          b.line(p,.02,-.871,p,.31,-.849,.084,.087,colour)
          b.line(p,.02,.763,p,.507,.547,.079,.086,colour)
          b.line(p,.02,.763,p,.315,.265,.087,.089,colour)
          b.line(p,.01,.746,p,.01,-.879,.056,.082,colour)
          b.line(p,.287,-.793,p,.341,.327,.044,.056,tone)
        }
        for(let k=0;k<6;k++)
          b.line(-.215,.502+.062*k,.381+.083*k,.215,.502+.062*k,.381+.083*k,.013,.022,tone)
      }
      b.hit(0,0,.629,1.988)
    })
  }
  for(const [x,n] of [[11.441,10],[42.066,11]]){
    for(let i=0;i<n;i++){
      const u=x+1.536*i,v=46.573+.0069*u
      lounger(u,v,.047*Math.sin(i*7.642+x),i*5+(i>>2)+n)
    }
  }
  for(const [i,v] of [19.286,20.924,22.597,29.844,31.193,32.824,38.108,40.264].entries())
    lounger(71.926+.147*Math.cos(v),v,Math.PI*.5-.066*Math.sin(i*2.754),i)
}

function promenade(b){
  const at=(x,y)=>[x,bathLevel(x,48.361+.0069*x)+y,48.361+.0069*x]
  const coast=[[2.79,.006],[73.56,.006]]
  const belt=(a,d,y,h,w,col)=>b.line(...at(a,y),...at(d,y),h,w,col,'metal')
  const a=coast[0][0],d=coast[1][0]
  belt(a,d,-.046,.742,.432,0x86847d)
  belt(a,d,.326,.067,.439,0xc6c6b9)
  belt(a,d,1.228,.064,.061,white)
  belt(a,d,.438,.049,.046,white)
  const count=b.level?53:457
  for(let i=0;i<=count;i++){
    const x=a+(d-a)*i/count
    const w=b.level||i%9===0?.057:.018
    belt(x-w/2,x+w/2,.799,.858,w,white)
  }
  const palette=[0xa02726,0x164570,0xea702e,0x284c92,0xca4a37,0x2d7253,0x223f77,0x102e78,0xb3282e,0x226445]
  for(let i=0;i<10;i++){
    const x=6.746+i*6.311
    b.pipe(at(x,.169),at(x,5.476),.049,0xc2cdcf,'metal',.03,6)
    const edge=(k,h)=>{
      const p=at(x,5.276+h)
      p[0]+=1.384*k
      p[1]+=.058*k*Math.sin(i+4.127*k)-.173*k
      p[2]+=.114*k*Math.sin(i+9.748*k)-.278*k
      return p
    }
    for(let k=0;k<5;k++){
      const a=k/5,d=a+.2
      const face=[edge(a,-.706),edge(d,-.706),edge(d,0),edge(a,0)]
      b.face('paint',palette[i],...face)
      b.face('paint',palette[i],...face.reverse())
    }
  }
}

function splash(b){
  // Continuous stepped curb to the play basin and its islands.
  const island=[[19.48,6.18],[22.217,8.696],[24.917,10.374],[28.44,9.268],[31.061,8.337],[33.129,5.633],[33.47,2.982]]
  const end=[[38.8,16.401],[38.136,18.749],[38.493,20.38],[39.481,21.63],[40.732,22.49],[42.883,22.942],[42.889,17.048]]
  for(const ring of [island,end]){
    for(let j=1;j<ring.length;j++){
      const [x,z]=ring[j-1],[u,v]=ring[j]
      b.line(x,1.831,z,u,1.831,v,.234,.236,blue,'paint')
      b.line(x,1.968,z,u,1.968,v,.061,.257,white,'paint')
    }
  }
  for(const [x,z,r] of [[24.718,3.778,2.119],[29.733,6.242,1.447],[50.906,4.633,2.198]]){
    b.pipe([x,1.597,z],[x,2.124,z],r,0x76cacf,'paint',r,26)
    b.pipe([x,2.061,z],[x,2.144,z],r+.026,blue,'paint',r+.026,26)
    b.pipe([x,2.113,z],[x,2.155,z],r-.222,0x318ab0,'cityRill',r-.222,26)
  }
  b.pipe([31.214,1.691,7.064],[31.214,2.618,7.064],.172,blue)
  b.pipe([31.214,2.518,7.064],[31.214,2.836,7.064],.357,navy,'paint',1.037,20)
  for(const [x,z] of [[43.66,9.132],[43.66,6.591],[39.931,9.132],[39.931,6.591]]){
    b.pipe([x,1.593,z],[x,4.603,z],.085,0xf49c1e,'paint',.085,8)
  }
  b.box(41.796,2.641,7.864,4.031,.244,2.697,0x8b4297)
  for(const s of [-1,1]){
    const z=7.861+s*1.27
    b.line(39.984,3.676,z,43.69,3.676,z,.076,.076,0xf2ca2c)
    if(b.level<2)for(let i=0;i<22;i++)
      b.box(40.088+i*.16,3.214,z,.033,.96,.033,0xf2b51d)
  }
  for(let i=0;i<11;i++){
    const u=i/10
    const x=40.201-u*5.092,y=2.144+.773*Math.cos(u*Math.PI*.961),z=7.71+u*3.253
    if(i<10){
      const a=u+.1
      b.pipe([x,y,z],[40.201-a*5.092,2.144+.773*Math.cos(a*Math.PI*.961),7.71+a*3.253],
        .499,0x86409b,'paint',.499,10,false)
    }
  }
  for(let i=0;i<3;i++){
    const x=41.16+i*2.036,z=5.61+i*.239
    b.pipe([x,1.734,z],[x,4.484,z],.094,0x2a9857)
    b.pipe([x,4.484,z],[x-.857,4.484,z],.091,0x307d44)
    b.pipe([x-.857,4.481,z],[x-.857,4.163,z],.095,0x2a9857)
  }
}

export function bathsForecourt(b){
  slab(b)
  for(const [x,z,r] of bathUmbrellas)umbrella(b,x,z,r,0xbc5443)
  promenade(b)
  lanes(b)
  splash(b)
  if(b.level>1)return
  chairs(b)
  for(const p of [[5.279,31.292,1.559],[5.133,40.14,1.559],
    [63.812,40.437,-1.58],[63.889,31.446,-1.58]])ladder(b,...p)
}
