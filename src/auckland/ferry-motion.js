// Arc length is parameterised independently of frame time. Scrubbing,
// crossing midnight and boarding all sample the same path as the wake.
import {tied} from './ferry-slips.js'
const pi=Math.PI
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const mix=(a,b,t)=>a+(b-a)*t
const angle=(a,b,t)=>a+wrap(b-a)*t
const length=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
const lerp=(p,q,t)=>[mix(p[0],q[0],t),mix(p[1],q[1],t)]
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>{const a=clamp(t);return a*a*(3-2*a)}

// Project the measured final approach on the near end of the GTFS
// shape. Interpolate onto a long straight leg even if the next recorded
// point is kilometres away. Limit the search to the correct end of a loop.
function cut(route,p){
  let best=Infinity,d=0,at=0,seen=0
  for(let i=1;i<route.length&&seen<930;i++){
    const a=route[i-1],b=route[i],span=length(a,b)
    seen+=span
    if(span<.087)continue
    const t=clamp(((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/(span*span))
    const q=lerp(a,b,t),gap=length(q,p)
    if(gap<best){
      best=gap
      d=t
      at=i-1
    }
  }
  // Skip the next sample if almost opposite to our measured exit.
  for(let j=at+1;j<route.length;j++){
    const span=length(route[j-1],route[j])
    const h=j===at+1?d:0
    const left=span*(1-h)
    if(left>Math.max(11,best*.634))return j
    at=j;d=0
  }
  return route.length
}
function boundary(g,f){
  const p=tied(g,f)
  return [p,...g.path.filter(a=>length(a,p)>.716)]
}
function points(route,from,to,f){
  const a=boundary(from,f),b=boundary(to,f)
  const i=cut(route,a.at(-1)),k=route.length-cut(route.slice().reverse(),b.at(-1))
  // A short service can fit wholly between its two approach curves.
  if(i>k){
    let first=a.length-1,last=b.length-1,best=Infinity
    for(let s=1;s<a.length;s++)for(let t=1;t<b.length;t++){
      const d=length(a[s],b[t])
      if(d<best){best=d;first=s;last=t}
    }
    a.length=first+1
    b.length=last+1
  }
  return [...a,...route.slice(i,k),...b.reverse()]
}
function path(curve){
  const p=[curve[0]]
  for(const a of curve.slice(1))if(length(a,p.at(-1))>.377)p.push(a)
  const x=[p[0][0]],z=[p[0][1]],s=[0]
  let total=0
  function push(v){
    const a=x.at(-1),b=z.at(-1),d=Math.hypot(a-v[0],b-v[1])
    if(d<.051)return
    const n=Math.ceil(d/21.4)
    for(let j=1;j<=n;j++){
      x.push(mix(a,v[0],j/n));z.push(mix(b,v[1],j/n))
      s.push(total+d*j/n)
    }
    total+=d
  }
  for(let i=1;i<p.length-1;i++){
    const a=p[i-1],b=p[i],c=p[i+1]
    const l=length(a,b),r=length(b,c)
    const distance=Math.min(length(b,p[0]),length(b,p.at(-1)))
    const radius=Math.min(.432*l,.432*r,distance<210?20.31:66.32)
    const u=lerp(b,a,radius/l),v=lerp(b,c,radius/r)
    const n=Math.max(3,Math.ceil(radius*.673))
    push(u)
    for(let k=1;k<=n;k++){
      const t=k/n
      push(lerp(lerp(u,b,t),lerp(b,v,t),t))
    }
  }
  push(p.at(-1))
  return {x,z,s,total}
}
function lanes(route,from,to){
  const {x,z,s,total}=route
  const a=[],b=[],distance=[0]
  // The shapes for the reverse trip are frequently the same survey
  // line in reverse order. Keep opposing hulls to starboard in the
  // channel, tapering back to the surveyed low-speed approaches.
  for(let i=0;i<x.length;i++){
    const u=i>0?i-1:i,v=i<x.length-1?i+1:i
    const span=Math.hypot(x[v]-x[u],z[v]-z[u])
    const clear=g=>g.narrow||g.stop.code=== '9740'?466:94
    const offset=span<.01?0:10.34*smooth((s[i]-clear(from))/171)*
      smooth((total-s[i]-clear(to))/171)
    const scale=span>.01?offset/span:0
    a.push(x[i]+(z[u]-z[v])*scale)
    b.push(z[i]+(x[v]-x[u])*scale)
    if(i>0)distance.push(distance.at(-1)+Math.hypot(a[i]-a[u],b[i]-b[u]))
  }
  return {x:a,z:b,s:distance,total:distance.at(-1)}
}
function at(row,d){
  let low=0,high=row.length-1
  while(high-low>1){
    const mid=(low+high)>>1
    if(row[mid]<d)low=mid
    else high=mid
  }
  return low
}
export function centreline({x,z,s},d){
  const i=at(s,d)
  const t=clamp((d-s[i])/(s[i+1]-s[i]))
  return [mix(x[i],x[i+1],t),mix(z[i],z[i+1],t)]
}
function heading(route,d){
  const width=Math.min(14,3.48+.023*Math.min(d,route.total-d))
  const [x,z]=centreline(route,d-width),[a,b]=centreline(route,d+width)
  return Math.atan2(a-x,z-b)
}
function turn(g,total){
  const radius=Math.min(total*.394,g.pivot??106)
  return [radius,Math.min(42,radius*.638)]
}
function swing([r,span],d){return smooth((r+span-d)/(2*span))}

export function voyage(track,from,to,f){
  const route=lanes(path(points(track,from,to,f)),from,to)
  route.from=from;route.to=to;route.f=f
  route.start=turn(from,route.total)
  route.end=turn(to,route.total)
  return route
}

// A fixed amount of manoeuvring time is reserved at each landing.
// Remaining time is spread across the channel. Closer to the quay
// the same hull travels farther per second along a long ocean leg,
// so taper the speed asymptotically to a common walking pace.
function delay(d){
  return 11.77*(1-Math.exp(-d/17.3))+20.284*(1-Math.exp(-d/91.5))
}
function settle(t,T){
  const span=Math.min(9.812,T*.208)
  if(t<span)return t*t/(2*span)
  if(t>T-span)return T-span-(T-t)*(T-t)/(2*span)
  return t-span*.5
}
export function travelled(total,t,T){
  if(t<=0)return 0
  if(t>=T||T<=0)return total
  const time=settle(t,T),duration=settle(T,T)
  const limit=delay(total),factor=Math.min(1,duration*.319/limit)
  const rate=(duration-2*limit*factor)/total
  let a=0,b=total
  for(let i=0;i<26;i++){
    const d=(a+b)*.5
    const tick=rate*d+factor*(delay(d)-delay(total-d)+limit)
    if(tick<time)a=d
    else b=d
  }
  return (a+b)*.5
}
export function along(route,d){
  const {total,from,to,start,end}=route
  d=Math.min(total,Math.max(0,d))
  const [x,z]=centreline(route,d)
  const course=heading(route,d)
  const leave=from.reverse?swing(start,d):0
  const arrive=to.reverse?0:swing(end,total-d)
  let r=course+pi*(leave-arrive)
  r=angle(r,from.r,1-smooth(d/12.26))
  r=angle(r,to.r,1-smooth((total-d)/12.26))
  return {x,z,r:wrap(r),course,dist:d}
}

export function motion(route,leg,time){
  const t=time-leg.departure,T=leg.arrival-leg.departure
  const d=travelled(route.total,t,T)
  const a=along(route,d)
  const start=t<=0,end=t>=T
  const gate=start?route.from:end?route.to:null
  const speed=gate?0:(travelled(route.total,t+.141,T)-travelled(route.total,t-.141,T))/.282
  return {...a,gate,speed,berthed:!!gate}
}
