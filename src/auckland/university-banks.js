// Open terrain cuts must also be closed on their exposed vertical
// boundaries. Rotated landings don't share the rectangular ends of
// the incoming runs. Clip each side to adjacent floors, retaining only
// the unsheltered part. A tunnel requires its lintel above the soffit,
// never a wall across the whole entrance.
import {walks,edges} from './university-paths.js'

function cover(ranges,entry){
  let lo=0,hi=1
  for(const [a,b,min,max] of ranges){
    if(Math.max(a,b)<min||Math.min(a,b)>max)return
    if(Math.abs(a-b)<1e-6)continue
    const t=(min-a)/(b-a),s=(max-a)/(b-a)
    lo=Math.max(lo,Math.min(t,s))
    hi=Math.min(hi,Math.max(t,s))
    if(lo>=hi)return
  }
  entry(lo,hi)
}
function side(out,m,p,q){
  const len=Math.hypot(p[0]-q[0],p[2]-q[2])
  const stops=[0,1],spans=[]
  const add=h=>(a,b)=>{
    stops.push(a,b)
    spans.push({a,b,h})
  }
  for(const f of walks){
    if(f===m)continue
    const line=u=>u[0]*f.c+u[2]*f.s-(f.x*f.c+f.z*f.s)
    const offset=u=>(u[2]-f.z)*f.c-(u[0]-f.x)*f.s
    const a=line(p),b=line(q)
    const left=p[1]-f.height(a),right=q[1]-f.height(b)
    const xy=[[a,b,-.041,f.l+.041],[offset(p),offset(q),-f.w-.041,f.w+.041]]
    cover([...xy,[left,right,-.251,.251]],add(f.soffit??0))
    // A raised deck may itself cross an open cut. Its underside and
    // the lower passage's lintel close the rim. Never extend the edge
    // down to the interpolated ground in the middle of that doorway.
    if(f.cut||f.soffit)cover([...xy,[left,right,2.06,Infinity]],add(0))
  }
  for(const e of edges){
    if(e.style==='rail'||m!==e.m)continue
    const line=u=>(u[0]-e.p[0])*e.c+(u[2]-e.p[2])*e.s
    const offset=u=>(u[2]-e.p[2])*e.c-(u[0]-e.p[0])*e.s
    cover([[line(p),line(q),-.005,e.l+.005],[offset(p),offset(q),-.011,.011]],add(0))
  }
  stops.sort((a,b)=>a-b)
  const pos=t=>p.map((v,i)=>v+(q[i]-v)*t)
  for(let i=1;i<stops.length;i++){
    const a=stops[i-1],b=stops[i],l=len*(b-a)
    if(l<.009)continue
    let lift=Infinity
    for(const s of spans)if(a>=s.a&&b<=s.b)lift=Math.min(lift,s.h)
    if(lift===0)continue
    // Bury the returns by the clipping tolerance so no slit opens
    // between a sloped abutment and a perpendicular retaining wall.
    const join=.043/len
    out.push({p:pos(a-join),q:pos(b+join),l:l+.086,m,lift:Number.isFinite(lift)?lift:0})
  }
}
let cache
export function remainingRims(){
  if(cache)return cache
  cache=[]
  for(const m of walks){
    if(!m.cut)continue
    const {point:p,w,l}=m
    const a=p(0,w),b=p(l,w),c=p(l,-w),d=p(0,-w)
    for(const [i,j] of [[a,b],[b,c],[c,d],[d,a]])side(cache,m,i,j)
  }
  return cache
}
