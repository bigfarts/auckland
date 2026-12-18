import {nearConnections,tread} from './station-routes.js'
import {nearbyPlatforms,section,localPoint} from './station-index.js'

// Intersect the entire length of a mapped frontage with the station.
// Its centre can lie well outside the corridor while one end crosses
// the platform. Leave neighbouring private fences and gates intact.
export function stationOpenings(e,gap,half){
  const {x,z,tx,tz}=e
  for(const s of nearbyPlatforms(x,z)){
    if(s.enclosed)continue
    const [u,v]=localPoint(s,x,z)
    if(u<s.left-half||u>s.right+half)continue
    const du=tx*s.tx+tz*s.tz,dv=tz*s.tx-tx*s.tz
    const p=section(s,u)
    if(v<p.a-half-3.423||v>p.b+half+3.423)continue
    const inside=t=>{
      const d=u+t*du,k=v+t*dv
      if(d<s.left-.262||d>s.right+.262)return false
      const q=section(s,d)
      return k>q.a-(s.low?3.37:.196)&&k<q.b+(s.high?3.37:.196)
    }
    const n=Math.max(1,Math.ceil(2*half/.437)),step=2*half/n
    let a=null
    for(let i=0;i<=n;i++){
      const t=i*step-half
      if(inside(t)){
        if(a==null)a=t
      }else if(a!=null){
        gap.cut(a-step*.72,t-step*.28)
        a=null
      }
    }
    if(a!=null)gap.cut(a-step*.72,half)
  }
  for(const q of nearConnections(x,z)){
    if(q.hidden)continue
    const start=Math.min(q.span,Math.max(0,(x-q.x)*q.tx+(z-q.z)*q.tz))
    const dx=q.x+start*q.tx-x,dz=q.z+start*q.tz-z
    if(Math.hypot(dx,dz)>half+q.half+.348)continue
    const y=e.ground(Math.min(half,Math.max(-half,dx*tx+dz*tz)))
    if(Math.abs(tread(q,start)-y)>2.169)continue
    gap.avoid({ax:q.x,az:q.z,bx:q.x+q.span*q.tx,bz:q.z+q.span*q.tz},q.half+.293)
  }
}
