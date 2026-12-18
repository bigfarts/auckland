// Grafton Gully. One continuous wearing course is shared by both
// carriageways, the tee above the motorway and the taper to Grafton Road.
import {dividedLanes} from './terrain-lanes.js'
import {gullyPoint as at,gullyXZ as plan,gullyLevel as y,gullyUV,bands,outline,rails,
  islands,northIsland,southIsland,kerbRise,cycleFloor,gullyYield} from './terrain-gully.js'
import {panel} from './streetscape-signs.js'
import {gullyMarkings} from './terrain-gully-paint.js'
import {stationStrip} from './night-lamps-strips.js'

const mix=(a,b,t)=>a+(b-a)*t
const grey=0xb6b2a6,edge=0xc7c2b2,rail=0x848889
const deep=u=>u< -2?.368:u<21?.862:u<46?.368:u<126?1.328:.393
const line=(b,a,c,h,w,col,mat='metal')=>b.line(...a,...c,h,w,col,mat)
// Outside and median paint lines on the two carriageways, in metres.
const running=[
  [-27,-9.16,-2.57,-.69,9.21],[0,-8.38,-1.8,.18,10.17],[20,-7.84,-1.16,.91,10.92],
  [40,-6.77,-.41,1.13,11.08],[55,-6.51,-.02,1.71,11.03],[65,-6.92,-.36,1.57,10.79],
  [75,-7.89,-1.32,.58,10.01],[85,-9.31,-2.78,-.84,8.58],[95,-11.37,-4.76,-2.85,6.67],
  [105,-14.21,-7.41,-5.55,4.18],[115,-17.53,-10.2,-8.24,1.35],
  [125,-21.72,-13.89,-11.86,-1.79],[135,-26.61,-18.17,-16.07,-3.92],[143.35,-29.8,-22.24,-20.01,-4.27]
]
function wheelPaths(b,x,z){
  const [u,v]=gullyUV(x,z)
  // Drivers spread out across the ramp mouths and the yellow box.
  const entry=1-Math.max(0,Math.min(.82,(20-Math.abs(u-38))*.078))
  const exit=1-Math.max(0,Math.min(.78,(14-Math.abs(u-98))*.108))
  dividedLanes(b,running,u,v,2,3,entry*exit)
}
function surface(b){
  for(const {a,b:e,l,r,p,q} of bands){
    const n=Math.ceil(Math.max(e-a,Math.abs(p-l),Math.abs(q-r))/1.87)
    const width=Math.ceil(Math.max(r-l,q-p)/1.66)
    for(let j=0;j<n;j++){
      const station=t=>{
        const u=mix(a,e,t),left=mix(l,p,t),right=mix(r,q,t)
        const row=[]
        for(let i=0;i<=width;i++)row.push(at(u,mix(left,right,i/width)))
        return row
      }
      const from=station(j/n),to=station((j+1)/n)
      const depth=deep((a+e)*.5)
      for(let k=0;k<width;k++){
        const top=[from[k],to[k],to[k+1],from[k+1]]
        // A triangle closes each pointed corner. Never send a zero-area
        // face to the normal or tangent builders.
        if(Math.abs(from[k][0]-from[k+1][0])<.000001)top.pop()
        else if(Math.abs(to[k][0]-to[k+1][0])<.000001)top.splice(1,1)
        const uv=top.flatMap(([x,,z])=>[x/4.65,z/4.65])
        b.face('bridgeRoad',0xd8dbd9,top[0],top[1],top[2],top[3],uv)
        for(const [x,,z] of top)wheelPaths(b,x,z)
        if(depth<.4)continue
        const soffit=top.map(([x,h,z])=>[x,h-depth,z]).reverse()
        b.face('pierFace',0x93918a,soffit[0],soffit[1],soffit[2],soffit[3],
          soffit.flatMap(([x,,z])=>[x/2.87,z/2.87]))
      }
    }
  }
  for(let i=0;i<outline.length;i++){
    const [a,l]=outline[i],[e,r]=outline[(i+1)%outline.length]
    const count=Math.ceil(Math.hypot(e-a,r-l)/1.8)
    for(let j=0;j<count;j++){
      const point=(t,h)=>at(mix(a,e,t),mix(l,r,t),h)
      const depth=deep(mix(a,e,(j+.5)/count))
      const p=point(j/count,0),q=point((j+1)/count,0)
      const s=point(j/count,-depth),t=point((j+1)/count,-depth)
      b.face('pierFace',grey,p,s,t,q,null,[.96,.72,.72,.96])
      if(depth<.4)continue
      line(b,point(j/count,-.125),point((j+1)/count,-.125),.24,.089,edge,'kerb')
      line(b,s,t,.118,.16,0x797974,'pierFace')
    }
  }
}

function parapets(b){
  // Battered concrete road barriers with closed end plates, a dark
  // reveal and small reflector mounts. No rail runs across a ramp mouth.
  for(const boundary of rails){
    let length=0
    const pts=[]
    for(let j=0;j<boundary.length;j++){
      const [u,v]=boundary[j],a=boundary[Math.max(0,j-1)],e=boundary[Math.min(boundary.length-1,j+1)]
      const dir=boundary===rails.at(-1)?-1:1
      const d=Math.hypot(e[0]-a[0],e[1]-a[1])
      const pu=-dir*(e[1]-a[1])/d,pv=dir*(e[0]-a[0])/d
      if(j)length+=Math.hypot(u-a[0],v-a[1])
      pts.push({u,v,pu,pv,length})
    }
    const profile=[[-.07,-.096],[.413,-.096],[.413,.121],[.258,.345],[.183,.855],[-.07,.855],[-.07,-.096]]
    const plinth=(p,w,h)=>at(p.u+p.pu*w,p.v+p.pv*w,h)
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],c=pts[i]
      const end=boundary===rails.at(-1)
      for(let j=1;j<profile.length;j++){
        const l=profile[j-1],r=profile[j]
        const points=[plinth(a,...l),plinth(c,...l),plinth(c,...r),plinth(a,...r)]
        const uv=[a.length/2.87,l[1],c.length/2.87,l[1],c.length/2.87,r[1],a.length/2.87,r[1]]
        if(!end){points.reverse();uv.splice(0,8,uv[6],uv[7],uv[4],uv[5],uv[2],uv[3],uv[0],uv[1])}
        b.face('pierFace',j===5?edge:j===3?0xa2a093:grey,...points,uv)
      }
      if(b.level<2){
        line(b,plinth(a,.414,.087),plinth(c,.414,.087),.056,.012,0x736f61,'kerb')
        if(Math.floor(c.length/9)>Math.floor(a.length/9)){
          const p=plinth(c,.2,.816)
          line(b,plinth(c,.181,.726),plinth(c,.185,.918),.083,.11,rail)
          line(b,p,plinth(c,.235,.819),.089,.106,end?0xe7d69b:0xd67d45,'paint')
        }
      }
    }
    for(const p of [pts[0],pts.at(-1)]){
      const tip=(a,h)=>plinth(p,a,h)
      const sides=[tip(-.069,-.091),tip(.413,-.091),tip(.25,.363),tip(-.069,.363)]
      const cap=[tip(-.069,.363),tip(.25,.363),tip(.183,.854),tip(-.069,.854)]
      for(const face of [sides,cap])b.face('kerb',edge,...face),b.face('kerb',edge,...face.reverse())
    }
  }
}

function medians(b){
  for(const strip of islands){
    const rise=kerbRise(strip)
    const colour=strip===northIsland?0x9a7362:strip===southIsland?0x9c8b78:0xa8a092
    for(let j=1;j<strip.length;j++){
      const [u,l,r]=strip[j-1],[t,p,q]=strip[j]
      // Subdivide along and across wider areas, following the tight
      // change in crossfall between the two SH16 off ramps.
      const n=Math.ceil(Math.max(t-u,Math.abs(l-p),Math.abs(r-q))/1.27)
      const m=Math.ceil(Math.max(r-l,q-p)/1.58)
      const point=(f,d,h)=>at(mix(u,t,f),mix(mix(l,p,f),mix(r,q,f),d),h)
      for(let k=0;k<n;k++){
        const a=k/n,c=(k+1)/n
        for(let i=0;i<m;i++){
          const left=i/m,right=(i+1)/m
          const top=[point(a,left,rise),point(c,left,rise),point(c,right,rise),point(a,right,rise)]
          b.face('path',colour,...top,top.flatMap(([x,,z])=>[x/2.7,z/2.7]))
        }
        for(const d of [0,1]){
          const center=.5*rise-.011
          line(b,point(a,d,center),point(c,d,center),rise+.026,strip===southIsland?.257:.143,
            strip===southIsland?0xdcd9c8:0xc9c5b8,'kerb')
          if(!b.level)line(b,point(a,d,.004),point(c,d,.004),.029,strip===southIsland?.292:.196,0x635f56,'kerb')
        }
      }
    }
    for(const [u,l,r] of [strip[0],strip.at(-1)])
      if(r-l>.08)line(b,at(u,l,rise*.5),at(u,r,rise*.5),rise,.143,edge,'kerb')
  }
}

// The painted give-way triangle points back towards the Grafton Road
// approach. Keep its sign on the refuge, clear of the turning lane.
function giveWay(b){
  const [u,v]=gullyYield,[x,h,z]=at(u,v,kerbRise(southIsland))
  b.at(x,h,z,.58276+.665,()=>{
    b.pipe([0,-.095,0],[0,2.437,0],.045,0xcccac1,'metal',.043,b.level?6:10)
    panel(b,{type:'give'},0,2.092,.074,1.04,.901)
    if(!b.level)for(const a of [1.976,2.327])b.box(0,a,.044,a<2?.312:.79,.048,.027,0x878881,'metal')
  })
}

function support(b,u,v,length=3.86){
  const [x,z]=plan(u,v),ground=b.ground(x,z),bottom=y(u,v)-1.39
  if(bottom<ground+1)return
  // The pile caps follow the skew of the median below.
  b.at(x,bottom,z,.58276+.281,()=>{
    const tall=bottom-ground+.78
    b.box(0,-tall*.5,0,length-.82,tall,1.297,0xa09f97,'pierFace')
    b.box(0,-.416,0,length+.52,.721,1.86,grey,'pierFace')
    for(let side of [-1,1]){
      const u=side*(length-.83)*.5
      b.pipe([u,-tall,0],[u,-.721,0],.643,0x9b9a92,'pierFace',.643,b.level?8:16)
      b.pipe([u,-1.416,0],[u,-.731,0],.643,0xaba99e,'pierFace',.943,b.level?8:16)
      b.box(u,-.029,0,.8,.194,1.03,0x585957)
    }
    if(!b.level)for(let j=2;j<tall;j+=1.22)for(let s of [-1,1])
      b.box(0,-j,s*.652,length-.813,.017,.014,0x747472)
  })
}

function viaduct(b){
  for(const v of [-10.3,-2.8,4.9])support(b,96.15-.299*v,v,4.11)
  for(const v of [-5.4,.86,8.21])support(b,68.57-.269*v,v)
  for(let j=0;j<3;j++){
    const u=[68.57,96.15,119.48][j],k=[.269,.299,.336][j]
    const l=[-7.4,-12.44,-13.63][j],r=[11.58,8.63,2.715][j]
    const deck=(v,h)=>at(u-k*v,v,h)
    for(let x=l;x<r;x+=1.8){
      const a=deck(x,-1.638),e=deck(Math.min(r,x+1.8),-1.638)
      line(b,a,e,.661,1.74,0x9d9b93,'pierFace')
    }
  }
  // Cast-in-situ junction with curved outer hollow-core units. These
  // narrow joints on the underside follow the common radius.
  if(b.level!==2){
    const curve=u=>.00253*(u-52)*(u-52)
    for(let i=0;i<10;i++){
      const v=-6.57+i*1.93
      const f=u=>at(u,v-curve(u),-1.34)
      for(let u=52;u<120;u+=4)line(b,f(u),f(u+4),.049,.068,0x65645e,'pierFace')
    }
  }
  endWalls(b)
}
// Retaining panels follow the skew at each landing. The top and
// bottom registers run continuously over the vertical panel joints.
function headwall(b,u,k,left,right,face,low,high=-1.15){
  const n=Math.ceil((right-left)/2.12)
  const panel=(v,h)=>at(u-k*v,v,h)
  for(let j=0;j<n;j++){
    const a=mix(left,right,j/n),e=mix(left,right,(j+1)/n)
    const p=panel(a,high),q=panel(e,high)
    const l=panel(a,low),r=panel(e,low)
    const row=face<0?[p,q,r,l]:[q,p,l,r]
    const len=(e-a)*Math.hypot(k,1)/2.87,h=(high-low)/2.87
    b.face('pierFace',j%3===2?0xaaa79d:grey,...row,[0,h,len,h,len,0,0,0],[.69,.69,.41,.41])
    line(b,p,q,.272,.4,0x94948b,'pierFace')
    if(!b.level){
      const front=(v,h)=>at(u-k*v+.029*face,v,h)
      line(b,front(a,high-.107),front(a,low),.019,.034,0x635f56,'kerb')
      for(let f=high-1.22;f>low+.22;f-=1.22)
        line(b,front(a,f),front(e,f),.016,.036,0x706e63,'kerb')
      line(b,front(a,low+.593),front(e,low+.593),.746,.2,0x898675,'pierFace')
    }
  }
}
function endWalls(b){
  headwall(b,53,.123,-7.91,12.1,1,-4.3)
  headwall(b,120.25,.337,-27.49,1.06,-1,-11.68)
}

function cycleway(b){
  // The upper roadway curves out of the first tunnel towards the signals.
  // The shared path below keeps the crossfall of the survey through the span.
  for(const d of [-1,1]){
    const u=10+6.58*d
    headwall(b,u,0,-12.73,10.63,-d,-5.42,-.797)
    const side=(v,h)=>at(u-.146*d,v,h)
    for(let i=-12;i<10;i+=2){
      line(b,side(i,-1.22),side(i+2,-1.22),.052,.067,rail)
      line(b,side(i,-1.33),side(i+2,-1.33),.061,.067,0x676462)
    }
    // The wing walls return into the grass on both sides of the trail.
    for(const s of [-1,1]){
      const v=s<0?-12.73:10.63
      const foot=(t,rise)=>{
        const pos=plan(u+d*t*2.9,v+s*t*4.7)
        return [pos[0],cycleFloor(u,v)+rise,pos[1]]
      }
      const p=foot(0,y(u,v)-cycleFloor(u,v)-.27),q=foot(1,.17)
      const l=foot(0,-.36),r=foot(1,-.36)
      b.face('pierFace',grey,p,q,r,l)
      b.face('pierFace',grey,q,p,l,r)
      line(b,p,q,.14,.246,edge,'kerb')
    }
  }
  for(let j=0;j<=10;j++){
    const u=3.5+j*1.3
    line(b,at(u,-12.71,-.861),at(u,10.65,-.861),.061,.064,0x616057,'pierFace')
  }
  if(!b.level)for(const u of [6.3,13.87]){
    const start=v=>at(u,v,-.884)
    line(b,start(-12.35),start(10.37),.037,.058,0x646562)
    for(let j=0;j<4;j++){
      const v=-9.943+j*5.927
      const [x,h,z]=start(v)
      b.at(x,h,z,.58276,()=>{
        b.box(0,-.032,0,1.377,.116,.239,0x697179,'metal')
        stationStrip(b,0,-.092,0,1.219,.041,.156,0xf2eee8,cycleFloor(u,v)+.132,true)
      })
    }
  }
}

export function gullyMesh(b){
  if(!b.covers(1743,-127))return
  surface(b)
  parapets(b)
  medians(b)
  giveWay(b)
  viaduct(b)
  cycleway(b)
  gullyMarkings(b)
}
