import {ShapeUtils,Vector2} from '../../vendor/three/three.module.js'

// A pitch meeting a concave footprint can be split by many temporary
// triangulation edges. Join the coplanar fragments before upload, retaining
// every true ridge, valley and eave. Coordinates are projected metres.
const eps=.00000031
const same=(q,r)=>Math.abs(q[0]-r[0])+Math.abs(q[1]-r[1])<eps
const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
function area(p){
  let a=0
  for(let i=2;i<p.length;i++)a+=turn(p[0],p[i-1],p[i])
  return a
}
function side(boundary,a,b){
  if(same(a,b))return
  const x=b[0]-a[0],z=b[1]-a[1],length=x*x+z*z
  const tol=eps*Math.sqrt(length)
  for(let i=boundary.length-1;i>=0;i--){
    const [c,d]=boundary[i]
    if(same(a,d)&&same(b,c)){
      boundary.splice(i,1)
      return
    }
    if(Math.abs(turn(a,b,c))>tol||Math.abs(turn(a,b,d))>tol)continue
    const u=(c[0]-a[0])*x+(c[1]-a[1])*z,v=(d[0]-a[0])*x+(d[1]-a[1])*z
    if(u<=v||Math.min(u,length)-Math.max(v,0)<=tol)continue
    boundary.splice(i,1)
    side(boundary,a,d)
    side(boundary,c,b)
    return
  }
  boundary.push([a,b])
}
function simplify(p){
  for(let i=p.length-1;i>=0&&p.length>2;i--){
    const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length]
    if(Math.abs(turn(a,b,c))<eps)p.splice(i,1)
  }
}
function stitch(parts){
  const f=parts[0].f,remaining=[]
  let expected=0,budget=0
  for(const part of parts){
    const p=part.p,n=p.length
    if(n<3)continue
    const size=area(p)
    if(Math.abs(size)<eps)continue
    expected+=Math.abs(size)
    budget+=n-2
    for(let i=0;i<n;i++){
      const a=p[i],b=p[(i+1)%n]
      if(size<0)side(remaining,a,b)
      else side(remaining,b,a)
    }
  }
  const merged=[]
  let actual=0
  while(remaining.length){
    const [a,b]=remaining.pop(),p=[a,b]
    let end=b
    while(!same(end,a)){
      let follow=-1
      for(let k=0;k<remaining.length;k++)if(same(end,remaining[k][0])){
        if(follow!==-1)return parts
        follow=k
      }
      if(follow<0)return parts
      end=remaining[follow][1]
      remaining.splice(follow,1)
      if(!same(end,a))p.push(end)
    }
    simplify(p)
    const span=area(p)
    // A hole or a ring touching itself is rare. Keep the already verified
    // convex pieces in that case instead of guessing its triangulation.
    if(span>eps)return parts
    if(span>=-eps)continue
    budget-=p.length-2
    if(budget<0)return parts
    const convex=p.every((v,i)=>turn(v,p[(i+1)%p.length],p[(i+2)%p.length])<=eps)
    if(convex){
      actual-=span
      merged.push({p,f})
    }else{
      const triangles=ShapeUtils.triangulateShape(p.map(q=>new Vector2(q[0],q[1])),[])
      for(const t of triangles){
        const q=t.map(i=>p[i])
        actual+=Math.abs(area(q))
        merged.push({p:q,f})
      }
    }
  }
  return Math.abs(expected-actual)<.00001?merged:parts
}
export function patches(pieces,count){
  if(pieces.length<3)return pieces
  const groups=Array.from({length:count},()=>[])
  for(const item of pieces)groups[item.f[3]].push(item)
  const result=[]
  for(const group of groups){
    if(group.length<2||group.length>92)result.push(...group)
    else result.push(...stitch(group))
  }
  return result
}

// Replacing a measured roof in a quantised skyline must leave the original
// archive spans reproducible. Only mark the newly built pitch records.
export const replacementPitches=new WeakSet()

// A long edge and a series of short edges on the adjacent slope meet
// exactly in projected metres. Independently rounding their ends to the
// 1/32 m skyline grid opens cracks. Share the intermediate corner on both
// sides, retaining the existing triangulation everywhere else.
function between(a,b,points){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=dx*dx+dz*dz
  if(len<eps*eps)return
  const tol=eps*Math.sqrt(len)
  let cuts
  for(const q of points){
    const x=q[0]-a[0],z=q[1]-a[1]
    const t=x*dx+z*dz
    if(t<=tol||t>=len-tol||Math.abs(x*dz-z*dx)>tol)continue
    if(!cuts)cuts=[]
    if(!cuts.some(p=>same(p,q)))cuts.push(q)
  }
  if(cuts?.length>1)cuts.sort((p,q)=>(p[0]-q[0])*dx+(p[1]-q[1])*dz)
  return cuts
}

function split(out,f,a,b,c,ab,bc,ca){
  if(ab){
    let p=a
    for(const q of ab){
      split(out,f,c,p,q,p===a?ca:null,null,null)
      p=q
    }
    split(out,f,p,b,c,null,bc,null)
  }else if(bc)split(out,f,b,c,a,bc,ca,null)
  else if(ca)split(out,f,c,a,b,ca,null,null)
  else out.push({p:[a,b,c],f})
}

export function joinPatches(panels){
  if(panels.length<2)return panels
  const points=[],out=[]
  for(const {p} of panels)points.push(...p)
  for(const panel of panels){
    const {p,f}=panel,n=p.length
    const cuts=p.map((a,i)=>between(a,p[(i+1)%n],points))
    if(cuts.some(Boolean)){
      for(let i=2;i<n;i++)split(out,f,p[0],p[i-1],p[i],
        i===2?cuts[0]:null,cuts[i-1],i===n-1?cuts[i]:null)
    }else out.push(panel)
  }
  return out
}
