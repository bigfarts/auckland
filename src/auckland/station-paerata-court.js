import {section,groundPoint} from './station-index.js'
import {courtLevel,wingEdge,outerCourt,gateBoundary,paerataGate} from './station-paerata-plan.js'

// On the west side the platform continues in a single unbroken pour.
// The short lead to the gates is part of the asphalt, with a concrete
// equipment plinth under the shelter. Follow the actual splay of the
// fence on the stair side, including the wedge beyond the kiosk.
const [cx,cz,y,,yaw]=paerataGate
const si=Math.sin(yaw),co=Math.cos(yaw)
const ink=0x242931,silver=0xb3b6b8
const atGate=([x,z])=>[cx+x*co+z*si,cz+z*co-x*si]
const columns=new WeakMap()
function profile(s){
  if(columns.has(s))return columns.get(s)
  const cuts=[...wingEdge.map(p=>p[0]),...s.rows.map(p=>p[0]).filter(u=>u> -35.28&&u< -14.36)]
  // Where the existing sloping platform intersects the rear boundary.
  let l=cuts[0],r=cuts[1]
  for(let j=0;j<16;j++){
    const m=(l+r)/2
    if(outerCourt(m)<section(s,m).b)l=m
    else r=m
  }
  cuts[0]=r
  for(const z of [0,2.48]){
    const [x,a]=wingEdge[0],[u,b]=wingEdge[1]
    cuts.push(x+(z-a)*(u-x)/(b-a))
  }
  cuts.sort((a,b)=>a-b)
  const rows=[]
  const add=u=>{
    const p=section(s,u)
    p.c=outerCourt(u)
    rows.push(p)
  }
  add(cuts[0])
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i]
    const n=Math.ceil((b-a)/.67)
    for(let j=1;j<=n;j++)add(j===n?b:a+(b-a)*j/n)
  }
  columns.set(s,rows)
  return rows
}
function apron(b,s){
  const rows=profile(s)
  const at=(p,v)=>[p.u,courtLevel(p,v),v]
  function edge(p,q){
    const [x,h,z]=p,[u,f,v]=q
    b.face('pierFace',0x9d9c90,[x,h-.942,z],[u,f-.942,v],q,p,
      [0,0,Math.hypot(x-u,z-v),0,Math.hypot(x-u,z-v),.94,0,.94],[.25,.25,.83,.83])
  }
  for(let j=1;j<rows.length;j++){
    const p=rows[j-1],q=rows[j]
    const mid=(p.u+q.u)*.5
    if(!b.covers(...groundPoint(s,mid,(p.b+q.c)*.5)))continue
    const point=(p,f)=>{
      const a=Math.min(0,p.c)
      const v=f<=1?p.b+(a-p.b)*f:Math.min(p.c,f===2?2.48:p.c)
      return at(p,v)
    }
    const bands=[0,.25,.5,.75,1,2,3]
    for(let i=1;i<bands.length;i++){
      const a=bands[i-1],c=bands[i]
      const A=point(p,a),B=point(p,c),C=point(q,c),D=point(q,a)
      if(Math.max(B[2]-A[2],C[2]-D[2])<1e-6)continue
      if(a===2)b.face('stationCast',0x737574,A,B,C,D,
        [p.u,A[2],p.u,B[2],q.u,C[2],q.u,D[2]])
      else b.face('stationDeck',0x55565b,A,B,C,D,
        [p.u,A[2]-p.a,p.u,B[2]-p.a,q.u,C[2]-q.a,q.u,D[2]-q.a])
    }
    edge(at(p,p.c),at(q,q.c))
    if(j===rows.length-1)edge(at(q,q.c),at(q,q.b))
  }
}

// Rigid welded panels with a galvanised heel and two transverse wires.
// Keep intermediate uprights on the same grade as the paved approach.
function fence(b,s,A,B){
  const [a,c]=A,[x,z]=B,span=Math.hypot(a-x,c-z)
  const n=Math.max(1,Math.round(span/2.29))
  const pt=t=>{
    const u=a+t*(x-a),v=c+t*(z-c)
    return [u,courtLevel(section(s,u),v),v]
  }
  const angle=Math.atan2(c-z,x-a)
  const high=1.811
  for(let i=1;i<=n;i++){
    const [l,h,d]=pt((i-1)/n),[r,k,e]=pt(i/n)
    if(!b.covers(...groundPoint(s,(l+r)*.5,(d+e)*.5)))continue
    b.at(l,h,d,angle,()=>{
      const rise=k-h,w=span/n
      for(const pos of i===n?[0,w]:[0]){
        const base=pos?rise:0
        b.box(pos,base+.899,0,.066,1.851,.066,ink,'metal')
        if(!b.level)b.box(pos,base+.011,0,.132,.025,.132,ink,'metal')
      }
      for(const h of [.123,1.448])b.line(0,h,0,w,h+rise,0,.027,.032,ink,'metal')
      if(b.level===2)return
      if(b.level){
        b.face('twine',ink,[0,.086,0],[w,rise+.086,0],[w,rise+high,0],[0,high,0],
          [0,32,w,32,w,32+high,0,32+high])
      }else{
        const bars=Math.max(2,Math.round(w/.124))
        for(let j=1;j<bars;j++){
          const u=j/bars
          b.box(w*u,rise*u+.947,0,.014,1.718,.014,ink,'metal')
        }
        b.line(0,.788,0,w,.788+rise,0,.017,.021,ink,'metal')
      }
    })
  }
}
function markings(b,s){
  if(b.level>1)return
  const own=(u,v)=>b.covers(...groundPoint(s,u,v))
  const up=(u,v)=>{
    const p=section(s,u)
    return v>p.b?courtLevel(p,v):p.by
  }
  const yellow=0xe5b33a,rib=0xf2c150
  function lead(a,c,x,z){
    const distance=Math.hypot(x-a,z-c)
    const n=Math.max(1,Math.round(distance/.603))
    const angle=Math.atan2(c-z,x-a)
    for(let i=0;i<n;i++){
      const u=a+(i+.5)*(x-a)/n,v=c+(i+.5)*(z-c)/n
      if(!own(u,v))continue
      const d=distance/n
      const l=up(u-.5*(x-a)/n,v-.5*(z-c)/n)
      const r=up(u+.5*(x-a)/n,v+.5*(z-c)/n)
      b.at(u,(l+r)*.5+.006,v,angle,()=>{
        b.box(0,0,0,d-.005,.009,.302,yellow)
        if(!b.level)for(let j=-1;j<2;j++)
          b.box(0,.006,j*.093,d-.048,.008,.034,rib)
      },0,Math.atan2(r-l,d))
    }
  }
  const crossing=-24.143
  // Turn from the boarding aisle at the branch for the western gate,
  // then return toward the foot of the stairs to the working exit.
  lead(crossing,-10.802,crossing,2.998)
  lead(crossing-.31,3.313,-32.387,3.313)
  lead(-32.701,3.001,-32.701,-7.117)
  lead(-32.701,-7.117,-34.241,-7.117)
  function warning(u,v,w){
    if(!own(u,v))return
    const p=(x,z)=>[u+x,y+.007,v+z]
    const a=-w*.5,d=w*.5
    b.face('tactile',yellow,p(a,-.3),p(a,.3),p(d,.3),p(d,-.3),
      [0,.30001,0,.89999,w,.89999,w,.30001])
  }
  warning(-24.35,5.339,3.6)
  warning(-24.436,8.985,3.6)
  warning(-24.143,3.313,.6)
  warning(-32.701,3.313,.6)
}

export function westCourt(b,s){
  apron(b,s)
  markings(b,s)
  // Mapped cycle stands (OSM node 14107165529) sit outside the gate.
  // The survey point is beneath the fence, so seat each foot on the
  // unobstructed outer plinth. This entrance is not yet in public use.
  if(!b.level&&b.covers(...groundPoint(s,-31.64,7.642))){
    const rail=(a,c)=>b.pipe(a,c,.027,silver,'metal',.027,8)
    for(const u of [-32.43,-31.64,-30.85]){
      for(const side of [-1,1]){
        const a=8.012+.391*side
        rail([u,y+.009,a],[u,y+.764,a])
        rail([u,y+.764,a],[u,y+.83,a-.061*side])
        b.pipe([u,y+.001,a],[u,y+.02,a],.062,ink,'metal',.062,9)
      }
      rail([u,y+.83,7.682],[u,y+.83,8.342])
    }
  }
  const A=gateBoundary.map(atGate)
  fence(b,s,[-35.249,-4.86],A[0])
  fence(b,s,A[0],A[1])
  fence(b,s,A[1],A[2])
  fence(b,s,A[2],A[3])
  fence(b,s,A[8],A[9])
  fence(b,s,A[9],[-14.36,-5.051])
}
