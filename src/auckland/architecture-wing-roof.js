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

export function wingRoof(b,group,lines,colour){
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
  const near=b.level<2,rim=sections.rim??sections.trim,soffit=sections.soffit??0xc9c6ba
  const thickness=.128
  const frames=roofs.map(([,planes],index)=>{
    const h=(x,z)=>datum+level(planes,...local(x,z))
    return Object.assign(h,{style:2,colour,skin:'roof',wall:datum+.18,peak:datum+group.r[4]*.1,index,
      bends:e=>knots(planes,local(e.x,e.z),local(e.u,e.v))})
  })

  for(const [[l,r,a,d],planes] of roofs){
    const ring=[[l,a],[r,a],[r,d],[l,d]]
    for(const f of planes){
      let P=ring
      for(const g of planes)if(f!==g&&P.length)P=clip(P,q=>plane(g,...q)-plane(f,...q))
      if(P.length<3)continue
      const row=P.map(q=>point(q,plane(f,...q)))
      const [,x,z]=f,fall=Math.hypot(x,z)
      const dx=fall?x/fall:1,dz=fall?z/fall:0
      const uv=P.map(([u,w])=>[(w*dx-u*dz)/.615,(u*dx+w*dz)*Math.hypot(1,fall)/.615])
      for(let k=2;k<row.length;k++){
        const T=[row[0],row[k-1],row[k]]
        b.face('archIron',colour,...T,null,[...uv[0],...uv[k-1],...uv[k]])
        if(near)b.face('paint',soffit,...T.reverse().map(([x,y,z])=>[x,y-thickness,z]))
      }
      if(!near)continue
      for(let i=0;i<P.length;i++){
        const j=(i+1)%P.length,p=P[i],q=P[j],A=row[i],B=row[j]
        const ext=Math.abs(p[0]-q[0])<eps&&(Math.abs(p[0]-l)<eps||Math.abs(p[0]-r)<eps)||
          Math.abs(p[1]-q[1])<eps&&(Math.abs(p[1]-a)<eps||Math.abs(p[1]-d)<eps)
        if(ext){
          const lower=([x,y,z])=>[x,y-thickness,z]
          b.face('paint',rim,lower(A),lower(B),B,A,null,[.76,.76,1,1])
          b.line(...A,...B,.045,.029,shade(rim,.86),'paint')
          if(Math.abs(A[1]-B[1])<.022*Math.hypot(p[0]-q[0],p[1]-q[1])){
            const gutter=([x,y,z])=>[x,y-.097,z]
            b.line(...gutter(A),...gutter(B),.105,.086,rim,'paint')
          }
        }else if(p[0]<q[0]-eps||Math.abs(p[0]-q[0])<eps&&p[1]<q[1])
          b.line(...A,...B,.145,.054,shade(colour,1.065),'paint')
      }
    }
  }

  const sides=lines.slice()
  for(const [i,e] of lines.entries()){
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
  const join=(b,paint)=>{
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
        b.face('plaster',paint,point(a,ba-.08),point(d,bd-.08),point(d,v),point(a,y),
          [0,ba,width,bd,width,v,0,y],[.59,.59,.95,.95])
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
