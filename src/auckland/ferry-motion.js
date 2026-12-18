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
// The public line is a centreline, often shared by several services.
// Fan out overtaking runs only in the broad eastern shipping channel.
// A berth, fairway and any short transverse crossing keep their own
// independently fitted centreline.
const spacing={MTIA:24.613,MTID:38.437,MTAR:38.437,PINE:52.216,HMB:66.278,
  RANG:80.103,RAK:22.611,HCRU:1.974,GULF:24.417}
function routeWidth(service,x,z,d){
  const span=spacing[service]
  const base=10.34
  if(service==='KPHS'&&x>2220&&x<6170)
    return base-4.895*smooth((x-2220)/883)*smooth((6170-x)/924)
  if(service==='KPHS'&&x>8720&&x<14440)
    return base+19.38*smooth((x-8720)/991)*smooth((14440-x)/1249)
  if((service==='HOBS'||service==='WSTH')&&x< -1310&&x> -2140)
    return base+9.124*smooth((x+2140)/267)*smooth((-1310-x)/267)
  if(span==null||x<1510||z> -1700)return base
  const channel=smooth((x-1510)/156)*smooth((-z-1710)/216)
  const central=1-smooth((x-7600)/1340)
  const island=(service==='MTIA'||service==='MTID'||service==='MTAR')?
    smooth((x-16200)/1580)*smooth((21800-x)/930):0
  return mix(base,span,smooth((d-212)/293)*Math.max(central,island)*channel)
}
function lane(g,d){
  if(g.stop.code==='9702')return smooth((d-53)/78)
  const clear=g.stop.code==='9640'?118:g.narrow||g.stop.code==='9740'?466:81
  return smooth((d-clear)/119)
}
function lanes(route,from,to,service){
  const {x,z,s,total}=route
  const a=[],b=[],distance=[0]
  // The shapes for the reverse trip are frequently the same survey
  // line in reverse order. Keep opposing hulls to starboard in the
  // channel, tapering back to the surveyed low-speed approaches.
  for(let i=0;i<x.length;i++){
    const u=i>0?i-1:i,v=i<x.length-1?i+1:i
    const span=Math.hypot(x[v]-x[u],z[v]-z[u])
    const width=routeWidth(service,x[i],z[i],Math.min(s[i],total-s[i]))
    const offset=span<.01?0:width*lane(from,s[i])*lane(to,total-s[i])
    // Two small craft can pass abreast in the wider reach between
    // Pine Harbour's fingers and the north breakwater, ahead of the turn.
    const inlet=(from.stop.code==='9740'||to.stop.code==='9740')?
      5.64*smooth((x[i]-21083)/44)*smooth((21184-x[i])/38):0
    const scale=span>.01?(offset+inlet)/span:0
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
  const radius=Math.min(total*.394,g.pivot??(g.stop.code==='9740'?389:106))
  return [radius,Math.min(42,radius*.638)]
}
function swing([r,span],d){return smooth((r+span-d)/(2*span))}

// Spacing for services whose published calls coincide in the same
// fairway. These are small advances (+) or holds (−), in seconds,
// on the outer approach to each end, fitted against all vessel pairs.
// Keys refer to piers, not feed-specific trip or shape identifiers.
const passing={
  KPHM:{'9699-9793':[-12,-12]},
  DEV:{'9702-9670':[0,4],'9670-9702':[0,2]},
  MTIA:{'9711-9790':[-2,4]},MTID:{'9713-9792':[2,0]},
  PINE:{'9740-9703':[-2,32]},
  BAYS:{'9640-9701':[0,-6]},BIRK:{'9660-9701':[0,20]}
}
function timeAt([a,b],t,T){
  // Blend offshore and ease all the way back to zero at each landing.
  // The bound keeps the integral strictly increasing on shorter trips.
  const w=Math.min(134,T*.201),limit=Math.min(1,w/(3.6*Math.max(Math.abs(a),Math.abs(b))))
  const adjust=mix(a,b,smooth((t/T-.24)/.52))
  return t+adjust*limit*smooth(t/w)*smooth((T-t)/w)
}

export function voyage(track,from,to,f,service){
  const route=lanes(path(points(track,from,to,f)),from,to,service)
  route.from=from;route.to=to;route.f=f
  route.passing=passing[service]?.[from.stop.code+'-'+to.stop.code]
  route.start=turn(from,route.total)
  route.end=turn(to,route.total)
  pace(route)
  return route
}

// Pair a distance-dependent harbour speed with time reserved for a
// low-speed pivot before reversing. The integral is monotone even on
// the shortest transfer. The remainder of the published interval is
// spread over the route, so a slower leg never accelerates at its ends.
function landingDelay(g,d,reverse,pivot){
  const marina=g.narrow||g.stop.code==='9740'
  const turn=reverse?42.276*(1-swing(pivot,d)):0
  const fairway=marina?.316*Math.min(d,479):0
  return turn+fairway+12.219*(1-Math.exp(-d/18.2))+22.86*(1-Math.exp(-d/102.7))
}
function pace(route){
  const {from,to,total,start,end}=route
  const first=d=>landingDelay(from,d,from.reverse,start)
  const last=d=>landingDelay(to,d,!to.reverse,end)
  const offset=last(total)
  route.delay=route.s.map(d=>first(d)+offset-last(total-d))
}
function settle(t,T){
  const span=Math.min(10.47,T*.205)
  if(t<span)return t*t/(2*span)
  if(t>T-span)return T-span-(T-t)*(T-t)/(2*span)
  return t-span*.5
}
export function travelled(route,t,T){
  const {total,s,delay}=route
  if(t<=0)return 0
  if(t>=T||T<=0)return total
  if(route.passing)t=timeAt(route.passing,t,T)
  const time=settle(t,T),duration=settle(T,T)
  const limit=delay.at(-1),factor=Math.min(1,duration*.641/limit)
  const rate=(duration-limit*factor)/total
  const when=i=>s[i]*rate+factor*delay[i]
  let a=0,b=s.length-1
  while(b-a>1){
    const k=(a+b)>>1
    if(when(k)<time)a=k
    else b=k
  }
  const u=when(a),v=when(b)
  return mix(s[a],s[b],clamp((time-u)/(v-u)))
}

export function along(route,d){
  const {total,from,to,start,end}=route
  d=Math.min(total,Math.max(0,d))
  const [x,z]=centreline(route,d)
  const course=heading(route,d)
  const leave=from.reverse?swing(start,d):0
  const arrive=to.reverse?0:swing(end,total-d)
  let r=course+pi*(leave-arrive)
  r=angle(r,from.r,1-smooth(d/(from.release??12.26)))
  r=angle(r,to.r,1-smooth((total-d)/(to.release??12.26)))
  return {x,z,r:wrap(r),course,dist:d}
}

export function motion(route,leg,time){
  const t=time-leg.departure,T=leg.arrival-leg.departure
  const d=travelled(route,t,T)
  const a=along(route,d)
  const start=t<=0,end=t>=T
  const gate=start?route.from:end?route.to:null
  const speed=gate?0:(travelled(route,t+.141,T)-travelled(route,t-.141,T))/.282
  return {...a,gate,speed,berthed:!!gate}
}
