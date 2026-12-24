import {shaftSite,shaftRadius} from './maungakiekie-plan.js'

// Dimensions are in the shaft frame, with +z out of the face being
// built. The shaft and the court are registered independently.
const turn=Math.PI*.5
const basalt=[0x3e3c3b,0x413f3d,0x343535,0x363534,0x3b3835,0x413e3c,0x3a3838]
const stone=[0xaba9a0,0xb4b3a9,0xbcbab2,0xb8b5ac,0xc1bfb4,0xbab9af,0xb4b2ac]
const half=y=>2.30-.052*y
const shade=[.742,.713,1,.977]

// The original photograph shows broad rough blocks between rubbed
// wedges. A raised centre catches light even on the shaded south face.
function boss(b,i,l,r,y,t,z,w,depth){
  const tint=basalt[i%basalt.length],u=i*.743
  const a=[l,y,z],c=[r,y,z],d=[r,t,w],e=[l,t,w]
  const p=(r-l)*.073,h=(t-y)*.094
  const a1=[l+p,y+h,z+depth],c1=[r-p,y+h*.856,z+depth*.904]
  const d1=[r-p*.816,t-h,w+depth],e1=[l+p,t-h*1.226,w+depth*1.183]
  const s=(r-l)*.63,v=(t-y)*.63
  b.face('ashlar',tint,a1,c1,d1,e1,[u,0,u+s,0,u+s,v,u,v],shade)
  for(const face of [[a,c,c1,a1],[c,d,d1,c1],[d,e,e1,d1],[e,a,a1,e1]])
    b.face('ashlar',tint,...face)
}

function core(b,i){
  for(const [y,t,z,w,n] of [[.008,.361,2.825,2.767,5],[.377,.652,2.757,2.518,5],
    [.669,1.242,2.502,2.459,5],[1.259,1.569,2.452,2.252,5],
    [4.674,4.993,2.103,2.079,6],[5.01,5.308,2.077,2.04,5],[5.326,5.856,1.996,1.922,6],
    [5.87,6.054,1.91,1.661,6],[6.065,6.31,1.676,1.661,5],[6.33,6.672,1.486,1.457,5]]){
    const count=b.level<2?n:1
    for(let k=0;k<count;k++){
      const l=k*2/count-1,r=l+2/count
      const a=l*z+.006,c=r*z-.006,d=r*w-.006,e=l*w+.006
      const tint=basalt[(i+3*k+n)%7],u=k*.148+i*.731+y
      if(y===.669&&b.level<2)boss(b,i+k,a,c,y,t,z,w,.043)
      else b.face('ashlar',tint,[a,y,z],[c,y,z],[d,t,w],[e,t,w],
        [u,y*.6,u+.51,y*.6,u+.51,t*.6,u,t*.6],shade)
    }
  }
  if(b.level>1)return
  for(let j=0;j<5;j++){
    const y=1.579+j*.53,t=y+.518
    const span=half(y)
    const div=j===4?[-span,-1.061,-.27,.81,span]:[-span,-1.315,-.662,.662,1.315,span]
    for(let q=1;q<div.length;q++){
      // The centre of the next three courses is a recessed bronze tablet.
      if(q===3&&j<4&&j>0)continue
      const l=div[q-1]+.007,r=div[q]-.007
      if(r-l<.1)continue
      if(j===0&&q===3)b.face('ashlar',0x69635b,
        [l,y,span],[r,y,span],[r,t,half(t)],[l,t,half(t)])
      else boss(b,i*11+j*7+q,l,r,y,t,span,half(t),.057)
    }
  }
  for(let k=0;k<6;k++){
    const t=4.255,l=(k-3)*.789
    boss(b,i*7+k,l+.007,l+.782,t,4.617,2.345,2.322,.085)
  }
}

// A narrow recessed joint and larger dressed quoin at each corner.
// Individual faces are two triangles with an unbroken metric texture.
function courses(b,i){
  if(b.level>1)return
  const rows=43,base=6.696,step=(27.524-base)/rows
  for(let j=0;j<rows;j++){
    const y=base+j*step,t=y+step-.013
    const z=shaftRadius(y),w=shaftRadius(t)
    const edges=j%2?[0,.157,.5,.843,1]:[0,.158,.336,.664,.842,1]
    for(let k=1;k<edges.length;k++){
      const key=i*137+j*33+k*17,u=j*.106+i*.43+k*.762
      const l=2*edges[k-1]-1,r=2*edges[k]-1
      const a=l*z+.005,c=r*z-.005,d=r*w-.005,e=l*w+.005
      const bottom=k===1||k===edges.length-1?.847:.968
      const tint=stone[(key+(j*j)%13)%7]
      b.face('ashlar',tint,[a,y,z+.005],[c,y,z+.005],[d,t,w+.005],[e,t,w+.005],
        [u,y*.162,u+(c-a)*.586,y*.162,u+(d-e)*.586,t*.162,u,t*.162],
        [bottom,bottom,.905,.912])
    }
  }
  for(const side of [-1,1]){
    const a=shaftRadius(base),c=shaftRadius(27.51)
    const u=side*(a-.069),v=side*(c-.069)
    b.face('ashlar',0x52524f,[u-.017,base,a+.009],[u+.017,base,a+.009],
      [v+.017,27.51,c+.009],[v-.017,27.51,c+.009])
  }
  const d=.903
  b.face('metal',0xb9c0bd,[-d,27.564,d],[d,27.564,d],[0,30.8,0])
}

function diagonal(b,i){
  // The centreline of the brace is 45 degrees to the shaft. Only the
  // exposed portion protruding through its two adjacent faces is needed.
  const bands=b.level<2?[
    [0,4.157,.817],[.364,4.025,.777],[.657,3.817,.732],[1.244,3.764,.723],
    [1.577,3.541,.647],[2.107,3.517,.635],[2.637,3.488,.627],
    [3.167,3.459,.619],[3.697,3.43,.609],[4.227,3.4,.599],
    [4.264,3.717,.657],[4.644,3.668,.653],[4.727,3.422,.596],[5.126,3.393,.584],[5.37,2.341,.512]
  ]:[[0,4.157,.817],[1.601,3.532,.647],[4.23,3.395,.604],[4.61,3.672,.647],[5.27,2.358,.541]]
  for(let k=1;k<bands.length;k++){
    const [y,z,h]=bands[k-1],[t,w,r]=bands[k]
    const rough=b.level<2&&((k>=5&&k<=9)||k===3||k===11)
    const material='ashlar'
    const tint=basalt[(k+3*i)%7],reach=1.846
    const q=[[-h,y,z],[h,y,z],[r,t,w],[-r,t,w]]
    if(rough)boss(b,k+i,-h,h,y+.009,t-.009,z,w,.085)
    b.face(material,tint,...q,null,shade)
    const inset=rough?.023:0
    for(const side of [-1,1]){
      const H=(h-inset)*side,R=(r-inset)*side
      const face=[[H,y,reach],[H,y,z],[R,t,w],[R,t,reach]]
      if(side>0)face.reverse()
      b.face(material,tint,...face,null,shade)
      if(!rough)continue
      // Narrow joints at the returns keep successive stones distinct
      // when seen along the axis of a corner rather than straight on.
      const left=side>0?-Math.min(z,w):reach,right=side>0?-reach:Math.min(z,w)
      b.at(0,0,0,side*turn,()=>boss(b,i+k+2,left,right,y+.014,t-.014,h-inset,r-inset,.037))
    }
  }
}

function tablet(b,i){
  const thin=0x37544d
  b.at(0,2.896,half(2.896)-.042,0,()=>{
    b.box(0,0,0,1.331,1.638,.083,0x283f3d,'patina')
    b.box(0,-.111,.054,.891,1.219,.04,i===0?0x392d2c:i===2?0x658279:0x527165,'patina')
    if(b.level>1)return
    for(const s of [-1,1]){
      b.box(s*.548,0,.065,.175,1.575,.065,thin,'patina')
      b.box(s*.446,-.079,.097,.019,1.294,.022,0x739186,'patina')
      b.box(s*.652,0,.086,.042,1.61,.083,0x4c4b44,'ashlar')
    }
    if(!b.level)for(const side of [-1,1]){
      const x=side*.546
      for(let k=0;k<10;k++){
        const y=-.627+.13*k
        for(const a of [-1,1]){
          const p=[x+a*.059,y+.074,.108]
          b.face('patina',k%2?0x395149:0x41605b,
            [x,y,.104],[x+a*.028,y+.047,.136],p,[x+a*.022,y+.015,.107])
        }
      }
    }
    b.box(0,.663,.074,1.107,.216,.051,0x527064,'patina')
    b.box(0,-.747,.102,1.048,.038,.024,0x627868,'patina')
  },-.052)
}

// An original simplified, cloaked bronze silhouette, carrying no portrait,
// inscription or copied relief. Cross-sections taper to the hem and drape
// over the shoulders. The figure stands above the north tablet.
function bronze(b){
  const dark=0x344341,light=0x54655e
  for(const [x,y,z,w,h,d] of [[0,4.822,1.994,1.193,.308,.643],
      [0,5.121,1.968,1.022,.328,.607],[0,5.469,1.903,.93,.389,.65],
      [0,5.845,1.797,.812,.385,.687],[0,6.086,1.743,.756,.116,.711]])
    b.box(x,y,z,w,h,d,0x4c5650,'ashlar')
  if(b.level>1)return
  b.at(0,6.147,1.687,0,()=>{
    const pipe=(a,c,r,s,tint=dark)=>b.pipe(a,c,r,tint,'patina',s,8)
    b.box(0,.043,0,.685,.103,.513,0x405650,'patina')
    for(const s of [-1,1]){
      const z=s*.069
      pipe([s*.133,.14,z],[s*.134,.563,z-.023],.059,.083)
      pipe([s*.133,.14,z-.062],[s*.148,.129,z+.176],.075,.049)
    }
    const n=24
    const rings=[[.427,.321,.254],[.539,.316,.246],[1.174,.271,.236],[1.591,.287,.231],
      [1.724,.329,.213],[1.837,.176,.127]]
    function point(j,k){
      const a=2*Math.PI*j/n,[y,r,d]=rings[k],fold=1+.035*Math.cos(a*9+k*.39)
      return [Math.sin(a)*r*fold,y+Math.sin(a)*(k<2?.053:.012),Math.cos(a)*d*fold]
    }
    for(let k=1;k<rings.length;k++)for(let j=0;j<n;j++)
      b.face('patina',k===2&&j%3===0?light:0x3e514d,point(j,k-1),point(j+1,k-1),point(j+1,k),point(j,k))
    pipe([0,1.737,0],[0,1.947,.038],.144,.093)
    pipe([0,1.876,.056],[-.02,2.028,.066],.074,.137,light)
    pipe([-.02,2.026,.066],[-.024,2.173,.032],.137,.11)
    pipe([-.023,2.112,-.013],[-.026,2.203,-.04],.134,.061,0x323633)
    pipe([-.024,2.164,-.067],[-.015,2.28,-.084],.053,.047)
    pipe([-.304,1.674,0],[-.355,1.289,.077],.101,.083)
    pipe([-.355,1.289,.077],[-.192,1.689,.222],.072,.053,light)
    pipe([.279,1.678,-.036],[.368,1.358,.008],.096,.071)
    pipe([.368,1.358,.008],[.245,1.153,.165],.082,.054,light)
    for(let k=0;k<3;k++)
      pipe([-.215,1.646-k*.091,.163],[.24,1.503-k*.088,.151],.057,.053,k%2?light:dark)
  })
}

export function monumentStone(b){
  const {x,z,yaw,top}=shaftSite
  for(let i=0;i<4;i++){
    b.at(x,top,z,yaw+i*turn,()=>{
      core(b,i)
      tablet(b,i)
      courses(b,i)
      if(i===0)bronze(b)
    })
    b.at(x,top,z,yaw+(i+.5)*turn,()=>diagonal(b,i))
  }
}
