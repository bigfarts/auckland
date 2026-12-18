// A continuous road may be split into separate bridge ways at a lane
// count change. The centre vertices already match but independent end
// normals leave a triangular slit all the way down to the road below.
// Give both halves a common mitre, then use the same scale for walking.
export function joinEdges(bridges){
  const joints=new Map()
  for(const list of bridges.owners.values())for(const s of list){
    const r=s.route
    if(r.pink||r.id===8371382||r.k>13)continue
    const add=(p,dir)=>{
      const key=Math.round(p.x*20)*8388608+Math.round(p.z*20)
      if(!joints.has(key))joints.set(key,[])
      joints.get(key).push({p,r,dir,d:s.d,w:r.half+(r.k<=9?.25:.04)})
    }
    if(s.start)add(s.a,1)
    if(s.end)add(s.b,-1)
  }
  for(const ends of joints.values()){
    if(ends.length<2)continue
    let best=0,pair
    for(let i=0;i<ends.length;i++)for(let j=i+1;j<ends.length;j++){
      const a=ends[i],b=ends[j]
      if((a.r.k<=9)!==(b.r.k<=9)||a.r===b.r||a.r.ramp&&b.r.ramp||Math.min(a.d,b.d)<.72||
          Math.abs(a.p.y-b.p.y)>.045||Math.max(a.w,b.w)>Math.min(a.w,b.w)*1.65)continue
      const sign=-a.dir*b.dir
      const dot=sign*(a.p.nx*b.p.nx+a.p.nz*b.p.nz)
      if(dot<.876)continue
      const cost=dot+(a.r.name&&b.r.name===a.r.name?.138:0)
      if(cost<=best)continue
      best=cost
      pair={a,b,sign,dot}
    }
    if(!pair)continue
    const {a,b,sign,dot}=pair
    const nx=(a.p.nx+sign*b.p.nx)/(1+dot),nz=(a.p.nz+sign*b.p.nz)/(1+dot)
    const half=(a.w+b.w)*.5
    if(half*Math.sqrt((1-dot)/(1+dot))>.63*Math.min(a.d,b.d))continue
    for(const [e,k] of [[a,1],[b,sign]]){
      e.p.scale=half/e.w
      e.p.nx=nx*k*e.p.scale
      e.p.nz=nz*k*e.p.scale
    }
  }
}

// These motorway paths share a slab in the LINZ aerial. Keep independent
// structures such as Te Ara I Whiti outside even when their edges align.
const sharedPaths=new Map([
  [24928366,421946078],   // Upper Harbour
  [35156344,35133643],    // Te Atatū
  [51720809,35133660],    // Lincoln Road
  [822084224,822084228],  // West Auckland off-ramp
  [788720786,473237993],  // Newton Road
  [788720787,473237993]
])

function motorwayEdge(ways,fw,id,path){
  const r=fw?.routes?.get(id)
  if(!r||!ways.has(path))return
  const route={...r,path,half:fw.station(r.first).half},segments=[]
  for(let i=r.startAt+1;i<=r.endAt;i++){
    const a=fw.station(r.first+i-1),b=fw.station(r.first+i)
    const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5
    const d=Math.hypot(b.x-a.x,b.z-a.z)
    if(d<.07)continue
    segments.push({a,b,x,z,d,tx:(b.x-a.x)/d,tz:(b.z-a.z)/d,route})
  }
  ways.set(id,{...route,segments})
}

// The road and path on the same span may be sampled at quite different
// intervals. Sweep both sets of actual mesh edges on one longitudinal
// axis, subdividing at every edge vertex, including split OSM ways.
export function spanWays(bridges,ids){
  const ways=new Map()
  for(const list of bridges.owners.values())for(const s of list){
    const r=s.route
    if(ids&&!ids.has(r.id)||r.pink||r.id===8371382)continue
    if(!ways.has(r.id))ways.set(r.id,{...r,segments:[]})
    ways.get(r.id).segments.push(s)
  }
  for(const [id,path] of sharedPaths)if(!ids||ids.has(id))motorwayEdge(ways,bridges.motorways,id,path)
  return ways
}

function profile(route,side,tx,tz,nx,nz){
  const point=p=>{
    const w=route.path?(side>0?p.left:-p.right):side*(route.half+(route.k<=9?.25:.04))
    const x=p.x+p.nx*w,z=p.z+p.nz*w
    const h=route.path?w*p.bank+(p.blend?.[side>0?1:0]||0):0
    return {u:x*tx+z*tz,v:x*nx+z*nz,y:p.y+.052+h}
  }
  const result=[]
  for(const segment of route.segments){
    let a=point(segment.a),b=point(segment.b)
    if(a.u>b.u)[a,b]=[b,a]
    if(b.u-a.u<.05)continue
    result.push({segment,a,b})
  }
  return result.sort((a,b)=>a.a.u-b.a.u)
}
function sample({a,b},t){
  const f=(t-a.u)/(b.u-a.u)
  return {v:a.v+(b.v-a.v)*f,y:a.y+(b.y-a.y)*f}
}

export function spanPieces(ways,[first,second,side,other,angle]){
  const a=ways.get(first),b=ways.get(second)
  if(!a||!b)return []
  const tx=Math.cos(angle*.0001),tz=Math.sin(angle*.0001)
  const nx=side*tz,nz=-side*tx
  const left=profile(a,side,tx,tz,nx,nz)
  const right=profile(b,other,tx,tz,nx,nz)
  const parts=[]
  let start=0
  for(const s of left){
    while(start<right.length&&right[start].b.u<=s.a.u)start++
    for(let i=start;i<right.length&&right[i].a.u<s.b.u;i++){
      const t=right[i]
      if((s.segment.tx*t.segment.tx+s.segment.tz*t.segment.tz)*side*other>-.86)continue
      if(s.segment.tx*tx+s.segment.tz*tz<.38)continue
      let u=Math.max(s.a.u,t.a.u),v=Math.min(s.b.u,t.b.u)
      if(v-u<.002)continue
      const cross=d=>{
        const l=sample(s,d),r=sample(t,d)
        return {u:d,l:l.v,r:r.v,h:l.y,y:r.y,w:r.v-l.v}
      }
      let p=cross(u),q=cross(v)
      if(Math.min(p.w,q.w)>9||Math.max(p.w,q.w)<.014)continue
      if(p.w<0)p=cross(u-p.w*(v-u)/(q.w-p.w))
      else if(q.w<0)q=cross(v+q.w*(v-u)/(p.w-q.w))
      if(q.u-p.u<.002||Math.max(p.w,q.w)>9.4)continue
      if(Math.max(Math.abs(p.y-p.h),Math.abs(q.y-q.h))>1.04)continue
      parts.push({a:s.segment,b:t.segment,p,q,tx,tz,nx,nz,side,other})
    }
  }
  return parts
}
