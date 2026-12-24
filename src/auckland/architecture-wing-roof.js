// Survey frame in metres. U runs along a wall, W goes into the building.
// Each wing has its own cap. A hip is the lower envelope of its planes,
// and the roof over a junction is the upper envelope of the wings.
import {shade} from '../mesh.js'
const eps=1e-6
const plane=([a,b,c],u,w)=>a+b*u+c*w
const at=([x,z],[u,w],t)=>[x+(u-x)*t,z+(w-z)*t]
const cuts=values=>values.sort((a,b)=>a-b).filter((v,i,r)=>!i||v-r[i-1]>eps)
const level=(planes,u,w)=>Math.min(...planes.map(q=>plane(q,u,w)))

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

// Cut the wall and the folded metal cap at the same stations. Testing
// just the end heights loses a ridge that passes through an opening.
function knots(planes,A,B){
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
function visible(P,i,f,roofs){
  let pieces=[P]
  for(const [j,[[l,r,a,d],other]] of roofs.entries()){
    if(j===i||!pieces.length)continue
    const [[x,y,v,w]]=roofs[i]
    if(l>=y||r<=x||a>=w||d<=v)continue
    const test=[p=>p[0]-l,p=>r-p[0],p=>p[1]-a,p=>d-p[1]]
    let tie=false
    for(const g of other){
      if(g.every((t,k)=>Math.abs(t-f[k])<eps)){tie=true;continue}
      test.push(p=>plane(g,...p)-plane(f,...p))
    }
    if(tie&&j>i)continue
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

function facets(roofs,emit){
  const faces=[]
  for(const [i,[[l,r,a,d],planes]] of roofs.entries()){
    const ring=[[l,a],[r,a],[r,d],[l,d]]
    for(const f of planes){
      let P=ring
      for(const g of planes)if(f!==g&&P.length)P=clip(P,q=>plane(g,...q)-plane(f,...q))
      if(P.length<3)continue
      for(const poly of visible(P,i,f,roofs))faces.push([poly,f,i])
    }
  }
  seams(faces,emit)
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
function wallSegments(e,zones,roofs,local,frames,datum){
  if(!Array.isArray(zones))return [{...e,tier:frames[zones]}]
  const A=local(e.x,e.z),B=local(e.u,e.v)
  const points=knots(zones.flatMap(i=>roofs[i][1]),A,B)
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


export function wingRoof(b,group,lines,colour,material='archIron'){
  const {sections,edge}=group
  const {base:[ox,oz,c,s],roofs,joints,portico}=sections
  const datum=group.r[2]*.1
  const local=(x,z)=>[c*(x-ox)+s*(z-oz),s*(x-ox)-c*(z-oz)]
  const point=([u,w],h)=>[ox+c*u+s*w,datum+h,oz+s*u-c*w]
  const height=(u,w,zones)=>{
    let distance=Infinity,top=-Infinity
    for(const k of zones){
      const [[l,r,a,d],planes]=roofs[k]
      const gap=Math.max(0,l-u,u-r,a-w,w-d)
      if(gap>distance+eps)continue
      if(gap<distance-eps)top=-Infinity
      distance=gap
      top=Math.max(top,level(planes,u,w))
    }
    return top
  }
  const all=roofs.map((_,i)=>i)
  const roof=(x,z)=>datum+height(...local(x,z),all)
  if(!b)return roof
  const near=b.level<2,rim=sections.rim??sections.trim??shade(colour,.85),soffit=sections.soffit??0xc9c6ba
  const thickness=.128
  const frames=roofs.map(([,planes],index)=>{
    const h=(x,z)=>datum+level(planes,...local(x,z))
    return Object.assign(h,{style:2,colour,skin:'roof',wall:datum+.18,peak:datum+group.r[4]*.1,index,
      bends:e=>knots(planes,local(e.x,e.z),local(e.u,e.v))})
  })

  facets(roofs,(P,f,index,split)=>{
    const [[l,r,a,d],planes]=roofs[index]
    const row=P.map(q=>point(q,plane(f,...q)))
    const [,x,z]=f,fall=Math.hypot(x,z)
    const dx=fall?x/fall:1,dz=fall?z/fall:0
    const tile=material==='panTiles'?1:.615
    const coords=([u,w])=>[(w*dx-u*dz)/tile,(u*dx+w*dz)*Math.hypot(1,fall)/tile]
    const uv=P.map(coords)
    const o=split?P.reduce(([x,z],[u,w])=>[x+u/P.length,z+w/P.length],[0,0]):P[0]
    const origin=point(o,plane(f,...o))
    for(let k=split?1:2;k<row.length+(split?1:0);k++){
      const j=k%row.length,T=[origin,row[k-1],row[j]]
      const [p,q,t]=T
      if(Math.abs((p[0]-q[0])*(t[2]-q[2])-(p[2]-q[2])*(t[0]-q[0]))<eps)continue
      b.face(material,colour,...T,null,[...coords(o),...uv[k-1],...uv[j]])
      if(near)b.face('paint',soffit,...T.reverse().map(([x,y,z])=>[x,y-thickness,z]))
    }
    if(!near)return
    for(let i=0;i<P.length;i++){
      const j=(i+1)%P.length,p=P[i],q=P[j],A=row[i],B=row[j]
      const u=q[0]-p[0],w=q[1]-p[1],span=Math.hypot(u,w)
      if(span<.008)continue
      const ext=Math.abs(u)<eps&&(Math.abs(p[0]-l)<eps||Math.abs(p[0]-r)<eps)||
        Math.abs(w)<eps&&(Math.abs(p[1]-a)<eps||Math.abs(p[1]-d)<eps)
      if(ext){
        // Do not hang a gutter into a wall or across a continuous hip.
        const U=(p[0]+q[0])*.5+.005*w/span,W=(p[1]+q[1])*.5-.005*u/span
        if(roofs.some(([[l,r,a,d],g],k)=>index!==k&&l<U&&U<r&&a<W&&W<d&&
            level(g,U,W)>plane(f,U,W)-thickness))continue
        const lower=([x,y,z])=>[x,y-thickness,z]
        b.face('paint',rim,lower(A),lower(B),B,A,null,[.76,.76,1,1])
        b.line(...A,...B,.045,.029,shade(rim,.86),'paint')
        if(Math.abs(A[1]-B[1])<.022*span){
          const gutter=([x,y,z])=>[x,y-.097,z]
          b.line(...gutter(A),...gutter(B),.105,.086,rim,'paint')
        }
      }else if((u>eps||Math.abs(u)<eps&&w>0)&&planes.some(g=>g!==f&&
        Math.abs(plane(g,...p)-plane(f,...p))<eps&&Math.abs(plane(g,...q)-plane(f,...q))<eps)){
        b.line(...A,...B,.145,.054,shade(colour,1.065),'paint')
      }
    }
  })

  const sides=group.volumes?[]:lines.slice()
  for(const [i,e] of lines.entries()){
    if(group.volumes){
      e.pieces=wallSegments(e,edge[i],roofs,local,frames,datum)
      sides.push(...e.pieces)
      continue
    }
    e.tier=frames[edge[i]]
    e.bandFace=sections.rear.includes(i)?2:1
  }
  let porch
  if(portico){
    const {side,soffit:h,posts}=portico,n=lines.length
    const left=lines[side],front=lines[(side+3)%n]
    const a=lines[(side+1)%n],d=lines[(side+2)%n]
    const top=Object.assign(()=>datum+h,{wall:datum+h,style:0,bends:()=>[0,1]})
    a.tier=d.tier=top
    const A=[left.u,datum+h,left.v],B=[a.u,datum+h,a.v],C=[front.x,datum+h,front.z]
    const D=[A[0]+C[0]-B[0],datum+h,A[2]+C[2]-B[2]]
    const wing=(e,p,q)=>{
      const [x,,z]=p,[u,,v]=q,w=Math.hypot(u-x,v-z)
      return {...e,x,z,u,v,w,cx:(x+u)*.5,cz:(z+v)*.5,
        nx:(z-v)/w,nz:(u-x)/w,yaw:Math.atan2(z-v,u-x),bandFace:1,suspended:h}
    }
    const extended=[wing(left,A,D),wing(front,D,C)]
    // Extend the upper surface through the corner. Openings may cross
    // the jamb of the recessed ground floor.
    left.suspendEnd=[extended[0].w,h]
    front.suspendStart=[extended[1].w,h]
    sides.push(...extended)
    porch={soffit:[A,B,C,D],extended,posts:posts.map(([x,z,w])=>[...point([x,z],h),w])}
  }
  const join=(b,paint,clad)=>{
    for(const [upper,lower,x,z,u,w,wall] of joints){
      const A=[x,z],B=[u,w]
      const h=roofs[upper][1],l=roofs[lower][1]
      if(wall!=null&&b.at){
        // Continue the actual cladding above a small projecting wing. A
        // clerestory can run uninterrupted over the change in floor plan.
        lines[wall].suspendEnd=[Math.hypot(x-u,z-w),level(l,...A)-.07,level(l,...B)-.07]
        continue
      }
      const steps=knots([...h,...l],A,B)
      for(let k=1;k<steps.length;k++){
        const a=at(A,B,steps[k-1]),d=at(A,B,steps[k])
        const y=level(h,...a),v=level(h,...d)
        const ba=level(l,...a),bd=level(l,...d)
        if(y+v<=ba+bd+eps)continue
        const width=Math.hypot(a[0]-d[0],a[1]-d[1])
        const U=point(a,ba-.08),V=point(d,bd-.08),L=point(a,y),R=point(d,v)
        if(clad)clad(U,V,L,R,width,rim)
        else b.face('plaster',paint,U,V,R,L,[0,ba,width,bd,width,v,0,y],[.59,.59,.95,.95])
      }
    }
    if(!porch||!near)return
    b.face('paint',soffit,...porch.soffit)
    for(const [x,y,z,width] of porch.posts){
      const ground=b.ground(x,z)-.17
      b.box(x,(y+ground)*.5,z,width,y-ground+.025,width,sections.post??sections.trim,'paint',.62)
    }
  }
  return Object.assign(roof,{sides,join,porch})
}
