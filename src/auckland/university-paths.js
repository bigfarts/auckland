// Each section describes one real walk plane in NZTM metres. Cuts,
// obstacles and rendered treads share this frame. Points are [x,z,y].
export const walks=[],edges=[]
export function axis(x,z,theta){
  const c=Math.cos(theta),s=Math.sin(theta)
  return (u,v,y)=>[x+c*u-s*v,z+s*u+c*v,y]
}
export function between(a,b){
  return axis(...a.slice(0,2),Math.atan2(b[1]-a[1],b[0]-a[0]))
}
export function passage(a,b,width,options={}){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),w=width*.5
  const c=dx/l,s=dz/l,grade=(b[2]-a[2])/l
  const height=t=>a[2]+grade*t
  const point=(t,v=0,h=0)=>[a[0]+t*c-v*s,height(t)+h,a[1]+t*s+v*c]
  const centre=point(l*.5)
  const m={x:a[0],z:a[1],c,s,l,w,height,point,centre,...options}
  walks.push(m)
  return m
}

export function guard(m,side,from=0,to=m.l,style='rail'){
  const v=side*(m.w-(style==='rail'?.085:0))
  return barrier(m,from,v,to,v,style)
}
export function barrier(m,a,v,b,w,style='rail'){
  const p=m.point(a,v),q=m.point(b,w),dx=q[0]-p[0],dz=q[2]-p[2]
  const l=Math.hypot(dx,dz)
  edges.push({p,q,m,l,c:dx/l,s:dz/l,style})
  return m
}
export function both(m,style='rail'){
  guard(m,-1,0,m.l,style)
  guard(m,1,0,m.l,style)
  return m
}

// The two Symonds Street crossings have footpaths above, a second
// level of movement below, and open stairs connecting the two. A map
// jump lands on the surface. A walker follows the nearest level.
export function crossing(x,z,prior){
  if(!campusCut(x,z,0))return null
  let best=null,cost=Infinity
  for(const m of walks){
    const dx=x-m.x,dz=z-m.z
    const t=dx*m.c+dz*m.s
    if(t<-.024||t>m.l+.024||Math.abs(dz*m.c-dx*m.s)>m.w+.016)continue
    const y=m.height(Math.min(m.l,Math.max(0,t)))
    const step=prior==null?-y:Math.abs(y-prior)
    if(m.under&&(prior==null||step>1.18)||step>=cost)continue
    best={m,y}
    cost=step
  }
  return best
}

export function hitsEdge(x,z,r,prior){
  if(!campusCut(x,z,r))return false
  for(const {p,q,m,c,s,l,style} of edges){
    const dx=x-p[0],dz=z-p[2],t=Math.min(l,Math.max(0,dx*c+dz*s))
    const d=r+(style==='rail'?.05:.102)
    if((dx-t*c)**2+(dz-t*s)**2>d*d)continue
    const floor=p[1]+t/l*(q[1]-p[1])
    const tall=style==='parapet'||style==='curtain'
    if(prior==null?m.under:prior<floor-1.48||prior>floor+(tall?5.37:1.31))continue
    return true
  }
  return false
}
export function campusCut(x,z,r){
  return x+r>1620&&x-r<2016&&z+r> -738&&z-r< -255
}
export function campusGardenClear(x,z,r=.2){
  if(!campusCut(x,z,r))return true
  for(const m of walks){
    if(m.under&&!m.cut)continue
    const dx=x-m.x,dz=z-m.z,t=dx*m.c+dz*m.s
    if(t> -r&&t<m.l+r&&Math.abs(dz*m.c-dx*m.s)<m.w+r)return false
  }
  return true
}
