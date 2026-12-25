// Keep the materials and mesh builder out of the two-dimensional atlas.
import {nearSegment} from './world-math.js'
import {shade} from '../mesh.js'
import {appearanceFor} from './architecture-appearance.js'
import {at,eps,facets,knots,level,plane,wallSegments} from './architecture-wing-math.js'
export {sectionPeak} from './architecture-wing-math.js'

function panelGap(ring,u,w){
  let inside=false,near=Infinity
  for(let k=0,j=ring.length-1;k<ring.length;j=k++){
    const [x,z]=ring[j],[a,d]=ring[k]
    if((z>w)!==(d>w)&&u<x+(a-x)*(w-z)/(d-z))inside=!inside
    near=Math.min(near,nearSegment(u,w,x,z,a,d))
  }
  return inside?0:Math.sqrt(near)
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
      const [box,planes,ring]=roofs[k]
      const gap=ring?panelGap(ring,u,w):Math.max(0,box[0]-u,u-box[1],box[2]-w,w-box[3])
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
  if(sections.grade&&group.r[13]?.length){
    // A measured stack can sit beside a party wall. Stop its sheet
    // flashing at the step instead of bridging to the adjacent roof.
    roof.trimApron=(x,z,a,b)=>{
      const [u,w]=local(x,z),[l,r]=local(a,b)
      let limit=1
      for(const [i,j,X,Z,U,V] of joints){
        if(i>j||nearSegment(u,w,X,Z,U,V)>.8)continue
        const d=(u-X)*(V-Z)-(w-Z)*(U-X),e=(l-X)*(V-Z)-(r-Z)*(U-X)
        if(d*e<=0&&Math.abs(d-e)>eps)limit=Math.min(limit,Math.max(0,d/(d-e)-.012))
      }
      return [x+(a-x)*limit,z+(b-z)*limit]
    }
  }
  const near=b.level<2,rim=sections.rim??sections.trim??shade(colour,.85),soffit=sections.soffit??0xc9c6ba
  const thickness=.128
  const inferred=group.stepped&&material==='panTiles'&&!sections.material
  const frames=roofs.map(([,planes],index)=>{
    const h=(x,z)=>datum+level(planes,...local(x,z))
    return Object.assign(h,{style:2,colour,skin:'roof',wall:datum+.18,peak:datum+group.r[4]*.1,index,
      bends:e=>knots(planes,local(e.x,e.z),local(e.u,e.v))})
  })

  const returns=sections.underlap?[...joints,...sections.underlap].map(([upper,lower,x,z,u,w])=>({
    upper,lower,inside:([a,d])=>(d-z)*(u-x)-(a-x)*(w-z)
  })):null
  facets(roofs,(P,f,index,split)=>{
    const [box,planes,ring,exterior]=roofs[index]
    const [l,r,a,d]=box??[]
    if(ring)split=true
    const row=P.map(q=>point(q,plane(f,...q)))
    const [,x,z]=f,fall=Math.hypot(x,z)
    const dx=fall?x/fall:1,dz=fall?z/fall:0
    // Use the same low-slope default as tierRoof and setbackRoof. A
    // steep main roof does not make its near-flat addition tiled.
    // An observed tiled main roof can adjoin a metal porch or low bay.
    const cover=sections.cover?.[index]??
      (inferred&&fall<.17&&!appearanceFor(group.id,fall)?.cover?'archIron':material)
    const tile=cover==='panTiles'?1:.615
    const coords=([u,w])=>[(w*dx-u*dz)/tile,(u*dx+w*dz)*Math.hypot(1,fall)/tile]
    const uv=P.map(coords)
    const o=split?P.reduce(([x,z],[u,w])=>[x+u/P.length,z+w/P.length],[0,0]):P[0]
    const origin=point(o,plane(f,...o))
    for(let k=split?1:2;k<row.length+(split?1:0);k++){
      const j=k%row.length,T=[origin,row[k-1],row[j]]
      const [p,q,t]=T
      if(Math.abs((p[0]-q[0])*(t[2]-q[2])-(p[2]-q[2])*(t[0]-q[0]))<eps)continue
      b.face(cover,colour,...T,null,[...coords(o),...uv[k-1],...uv[j]])
      if(near)b.face('paint',soffit,...T.reverse().map(([x,y,z])=>[x,y-thickness,z]))
    }
    if(!near)return
    for(let i=0;i<P.length;i++){
      const j=(i+1)%P.length,p=P[i],q=P[j],A=row[i],B=row[j]
      const u=q[0]-p[0],w=q[1]-p[1],span=Math.hypot(u,w)
      if(span<.008)continue
      const ext=exterior?exterior.some(([a,b])=>
        nearSegment((p[0]+q[0])*.5,(p[1]+q[1])*.5,...a,...b)<eps*eps):
        Math.abs(u)<eps&&(Math.abs(p[0]-l)<eps||Math.abs(p[0]-r)<eps)||
        Math.abs(w)<eps&&(Math.abs(p[1]-a)<eps||Math.abs(p[1]-d)<eps)
      if(ext){
        // Do not hang a gutter into a wall or across a continuous hip.
        const U=(p[0]+q[0])*.5+.005*w/span,W=(p[1]+q[1])*.5-.005*u/span
        if(!ring&&roofs.some(([[l,r,a,d],g],k)=>index!==k&&l<U&&U<r&&a<W&&W<d&&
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
  },returns)

  const sides=group.volumes?[]:lines.slice()
  for(const [i,e] of lines.entries()){
    if(group.volumes){
      const run=sections.splits?.[i]
      if(run){
        // The same wall continues below different roofs. Split the upper
        // wall at the two ends of each link, never the ground entrance.
        const a=[e.x,e.z],d=[e.u,e.v]
        e.pieces=run.map(([l,r,k])=>{
          const [x,z]=at(a,d,l),[u,v]=at(a,d,r)
          return {...e,x,z,u,v,cx:(x+u)*.5,cz:(z+v)*.5,w:e.w*(r-l),tier:frames[k]}
        })
      }else e.pieces=wallSegments(e,edge[i],roofs,local,frames,datum,returns)
      sides.push(...e.pieces)
      continue
    }
    // A single measured wall may sit below a continuous valley. Keep
    // its photo frame and cut its rake where the dominant wing changes.
    e.tier=Array.isArray(edge[i])?wallSegments(e,edge[i],roofs,local,frames,datum,returns)[0].tier:
      frames[edge[i]]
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
    // A parapet can stand above the sloping metal sheet. Keep suspended
    // lintels open beneath. Only a screen reaching grade blocks a walker.
    if(sections.parapets)for(const [x,z,u,w,a,h,d] of sections.parapets){
      const A=point([x,z],(a+h)*.5),B=point([u,w],(a+h)*.5)
      const col=group.coating??paint
      b.line(...A,...B,h-a,d,col,near?'archBrick':'paint')
      if(near)b.line(...point([x,z],h),...point([u,w],h),.037,d+.043,rim,'metal')
      if(a<=0&&b.hit)b.hit((A[0]+B[0])*.5,(A[2]+B[2])*.5,Math.hypot(x-u,z-w),d,
        Math.atan2(A[2]-B[2],B[0]-A[0]))
    }
    for(const [index,[upper,lower,x,z,u,w,wall]] of joints.entries()){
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
        if(clad)clad(U,V,L,R,width,rim,index,steps[k-1]*Math.hypot(x-u,z-w))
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
