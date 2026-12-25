// Survey frame in metres. U runs along a wall, W goes into the building.
// Each wing has its own cap. A hip is the lower envelope of its planes,
// and the roof over a junction is the upper envelope of the wings.
export const eps=1e-6
export const plane=([a,b,c],u,w)=>a+b*u+c*w
export const at=([x,z],[u,w],t)=>[x+(u-x)*t,z+(w-z)*t]
const cuts=values=>values.sort((a,b)=>a-b).filter((v,i,r)=>!i||v-r[i-1]>eps)
export const level=(planes,u,w)=>Math.min(...planes.map(q=>plane(q,u,w)))

function clip(p,inside){
  const out=[]
  let a=p.at(-1),v=inside(a)
  for(const d of p){
    const t=inside(d)
    if(v*t<0&&Math.min(Math.abs(v),Math.abs(t))>eps)out.push(at(a,d,v/(v-t)))
    if(t>=-eps)out.push(d)
    a=d
    v=t
  }
  return out
}

// Compare a proposed door hood against the same clipped roof faces
// that are rendered. A corner or a valley can cross the folded edge
// even if the eave at the door centre is high enough.
export function landingCover(base,step,thickness){
  if(!step||step.observed||step.flush||step.covered)return
  const [ox,oz,c,s]=base,{e:{cx,cz,nx,nz},y,l,r,depth,room}=step
  const u=c*(cx-ox)+s*(cz-oz),w=s*(cx-ox)-c*(cz-oz)
  const a=c*nz-s*nx,b=c*nx+s*nz
  const along=([x,z])=>(x-u)*a+(z-w)*b
  const out=([x,z])=>(x-u)*b-(z-w)*a
  // End folds span 20 cm, with a front lip beyond the landing.
  const limit=y+Math.min(room,3.36)+thickness+.048
  const bounds=[p=>out(p)-.012,p=>depth+.298-out(p),p=>along(p)-l+.204,p=>r+.204-along(p)]
  return (poly,f)=>{
    if(!poly.some(p=>plane(f,...p)<=limit))return false
    for(const inside of bounds){
      poly=clip(poly,inside)
      if(!poly.length)return false
    }
    return poly.some(p=>plane(f,...p)<=limit)
  }
}

// Cut the wall and the folded metal cap at the same stations. Testing
// just the end heights loses a ridge that passes through an opening.
export function knots(planes,A,B){
  const t=[0,1]
  for(const [k,p] of planes.entries())for(let j=0;j<k;j++){
    const d=q=>plane(p,...q)-plane(planes[j],...q),a=d(A),b=d(B)
    if(a*b<0)t.push(a/(a-b))
  }
  return cuts(t)
}

// Work in plan space. A second wing hides a facet only where *all*
// of its pitches lie above that facet. The hidden region is convex.
// Split the visible remainder into convex fragments for triangulation.
function visible(P,i,f,roofs,returns){
  let pieces=[P]
  for(const [j,[[l,r,a,d],other]] of roofs.entries()){
    if(j===i||!pieces.length)continue
    const [[x,y,v,w]]=roofs[i]
    if(l>=y||r<=x||a>=w||d<=v)continue
    const test=[p=>p[0]-l,p=>r-p[0],p=>p[1]-a,p=>d-p[1]]
    // A separately measured upper wall can sit well behind the drip
    // line. Continue the lower sheet all the way to the flashing.
    // A shared pitch remains a single sheet, even if the other side
    // of the gable continues beneath the adjoining roof to its wall.
    const same=g=>g.every((t,k)=>Math.abs(t-f[k])<eps)
    const tie=other.find(same)
    if(tie&&j>i)continue
    if(!tie&&returns)for(const e of returns)if(e.upper===j&&e.lower===i)test.push(e.inside)
    for(const g of other)if(g!==tie)test.push(p=>plane(g,...p)-plane(f,...p))
    pieces=pieces.flatMap(q=>{
      const parts=[]
      let p=q
      for(const mask of test){
        if(!p.some(u=>mask(u)>eps))return [q]
        if(p.some(u=>mask(u)<-eps)){
          const outside=clip(p,u=>-mask(u))
          if(outside.length>=3)parts.push(outside)
          p=clip(p,mask)
        }
        if(p.length<3)return [q]
      }
      return parts
    })
  }
  return pieces
}

// Two adjacent convex fragments may meet partway along an edge. Give
// both the same edge vertices before rounding to the 1/32 m skyline
// grid. Otherwise a T-junction can open into a thin strip of daylight.
function seams(faces,emit){
  const points=faces.flatMap(q=>q[0])
  for(const [poly,f,index] of faces){
    let split=false
    const ring=[]
    for(const [i,a] of poly.entries()){
      const d=poly[(i+1)%poly.length],u=d[0]-a[0],w=d[1]-a[1]
      const den=u*u+w*w,ts=[0]
      if(den<eps*eps)continue
      ring.push(a)
      for(const [x,z] of points){
        if(Math.abs((x-a[0])*w-(z-a[1])*u)>eps*Math.sqrt(den))continue
        const t=((x-a[0])*u+(z-a[1])*w)/den
        if(t>eps&&t<1-eps)ts.push(t)
      }
      for(const t of cuts(ts).slice(1)){
        ring.push(at(a,d,t))
        split=true
      }
    }
    if(ring.length>=3)emit(ring,f,index,split)
  }
}

export function facets(roofs,emit,returns){
  const faces=[]
  for(const [i,[box,planes,outline]] of roofs.entries()){
    const [l,r,a,d]=box??[]
    const ring=outline??[[l,a],[r,a],[r,d],[l,d]]
    for(const f of planes){
      let P=ring
      for(const g of planes)if(f!==g&&P.length)P=clip(P,q=>plane(g,...q)-plane(f,...q))
      if(P.length<3)continue
      // Party-line sections partition the building without overlapping.
      if(outline)faces.push([P,f,i])
      else for(const poly of visible(P,i,f,roofs,returns))faces.push([poly,f,i])
    }
  }
  seams(faces,emit)
}

// A gable above an open carport shares an exact directed segment in
// both skyline and walking geometry. Its opening has no wall at grade.
export function gablePanel({panel,head}){
  const [x,z,u,v]=panel.map(n=>n*.1)
  const w=Math.hypot(x-u,z-v)
  return {x,z,u,v,w,nx:(z-v)/w,nz:(u-x)/w,cx:(x+u)*.5,cz:(z+v)*.5,
    yaw:Math.atan2(z-v,u-x),suspended:head}
}

// The highest intersection may be well away from a corner of the plan.
export function sectionPeak(roofs){
  let peak=-Infinity
  facets(roofs,(poly,f)=>{
    for(const q of poly)peak=Math.max(peak,plane(f,...q))
  })
  return peak
}

// A single cadastral wall may run under a garage roof, a two-storey
// gable and a rear hip. Split the eave at actual jumps in height while
// leaving the continuous ground floor and any garage threshold intact.
export function wallSegments(e,zones,roofs,local,frames,datum,returns){
  if(!Array.isArray(zones))return [{...e,tier:frames[zones]}]
  const A=local(e.x,e.z),B=local(e.u,e.v)
  const points=knots(zones.flatMap(i=>roofs[i][1]),A,B)
  const limits=returns?.filter(p=>zones.includes(p.upper)&&zones.includes(p.lower))
  if(limits)for(const p of limits){
    const x=p.inside(A),y=p.inside(B)
    if(x*y<0)points.push(x/(x-y))
  }
  for(const i of zones){
    for(const [j,v] of roofs[i][0].entries()){
      const axis=j>>1,t=(v-A[axis])/(B[axis]-A[axis])
      if(t>eps&&t<1-eps)points.push(t)
    }
  }
  const stations=cuts(points)
  const intervals=[]
  for(let k=1;k<stations.length;k++){
    const a=stations[k-1],d=stations[k]
    const [u,w]=at(A,B,(a+d)*.5)
    let best=-1,distance=Infinity,h=-Infinity
    for(const i of zones){
      if(limits?.some(t=>t.upper===i&&t.inside([u,w])<0))continue
      const [[l,r,p,q],planes]=roofs[i]
      const gap=Math.max(0,l-u,u-r,p-w,w-q)
      const height=level(planes,u,w)
      if(gap<distance-eps||gap<=distance+eps&&height>h){
        best=i
        distance=gap
        h=height
      }
    }
    const y=t=>level(roofs[best][1],...at(A,B,t))
    const last=intervals.at(-1)
    if(!last||Math.abs(last.at(-1)[1]-y(a))>.175)intervals.push([[a,y(a)],[d,y(d)]])
    else{
      last.at(-1)[1]=(last.at(-1)[1]+y(a))*.5
      last.push([d,y(d)])
    }
  }
  const {nx,nz}=e
  return intervals.map(row=>{
    const a=row[0][0],d=row.at(-1)[0],w=e.w*(d-a)
    const x=e.x+nz*e.w*a,z=e.z-nx*e.w*a,u=e.x+nz*e.w*d,v=e.z-nx*e.w*d
    const bends=row.map(([t])=>(t-a)/(d-a))
    function height(px,pz){
      const t=((px-x)*nz-(pz-z)*nx)/w
      let k=1
      while(k<row.length-1&&t>bends[k])k++
      const q=(t-bends[k-1])/(bends[k]-bends[k-1])
      return datum+row[k-1][1]*(1-q)+row[k][1]*q
    }
    const tier=Object.assign(height,frames[zones[0]],{bends:()=>bends})
    return {...e,x,z,u,v,w,cx:(x+u)*.5,cz:(z+v)*.5,tier}
  })
}


// A single photographed wall may now have separate high and low
// skyline quads. Reproduce the exact cut, including its orientation,
// so a neighbouring or shifted surface cannot inherit the swatch.
export function steppedFaces({base:[ox,oz,c,s],roofs},{x,z,u,v}){
  const w=Math.hypot(u-x,v-z),e={x,z,u,v,w,nx:(z-v)/w,nz:(u-x)/w}
  const local=(x,z)=>[c*(x-ox)+s*(z-oz),s*(x-ox)-c*(z-oz)]
  return wallSegments(e,roofs.map((_,i)=>i),roofs,local,[],0)
}
