import {railProfiles} from './terrain-rail-data.js'

// Keep a clear passage from the public walkway into the station ramp
// or stair head. Distances run along the sampled centreline in metres.
const openings=new Map([
  [1000659757,[[-1,58.72,62]]],                              // Remuera
  [90522013,[[1,44.98,50.46]]],                              // Greenlane
  [740629478,[[-1,7.95,11.22]]],                             // Homai
  [1020828375,[[-1,8.23,12.57]]],                           // Grafton
  [1020828380,[[1,14.96,19.76]]],
  [1020828385,[[1,.39,4.28],[1,7.83,11.94],[1,16.19,20.34]]],
  [1022721859,[[-1,15.24,20.05]]],
  [1225302220,[[1,-1,1.88]]],                               // Mt Albert
  [1225302221,[[1,6.17,9]]],
  [1418768361,[[-1,6.156,33.465]]],                          // Panmure
  [223210053,[[1,40.11,42.35],[1,64.12,66.22]]]              // Point Resolution
])
function between(a,b,t){
  const p={}
  for(const k of ['x','z','y','nx','nz'])p[k]=a[k]+t*(b[k]-a[k])
  return p
}
export function landingRail(s,side){
  const cuts=openings.get(s.route.id)
  if(!cuts)return s
  const {a,b,d}=s
  for(const [face,start,end] of cuts){
    if(face!==side||start>=b.len||end<=a.len)continue
    // Every opening contains an existing cross section, so only one
    // length of railing can remain in an affected segment.
    if(start>a.len)return {a,b:between(a,b,(start-a.len)/d),d:start-a.len,finish:true}
    if(end<b.len)return {a:between(a,b,(end-a.len)/d),b,d:b.len-end}
    return null
  }
  return s
}

// Retain the continuous grade for walking. Build separately shaded
// risers, treads and narrow nosings on the corrected stair flights.
export function stairFlight(b,s,radius,nosing=0x726f64,lip=0){
  if(!railProfiles.has(s.route.id)||b.level===2)return false
  const rise=Math.abs(s.b.y-s.a.y)
  if(rise<.13||rise/s.d<.11)return false
  const up=s.a.y<s.b.y
  const a=up?s.a:s.b,end=up?s.b:s.a
  const n=Math.max(1,Math.round(rise/.167))
  const r=up?radius:-radius
  for(let i=0;i<n;i++){
    const t=i/n,p=between(a,end,t),q=between(a,end,(i+1)/n)
    const point=(v,d,h)=>[v.x+v.nx*d,h+.052,v.z+v.nz*d]
    const l=point(p,-r,p.y),m=point(p,r,p.y)
    const L=point(p,-r,q.y),R=point(p,r,q.y),f=point(q,-r,q.y),g=point(q,r,q.y)
    b.face('path',0xeeeae0,L,f,g,R)
    b.face('kerb',0xaaa9a2,l,L,R,m)
    b.face('kerb',0xa5a299,l,f,L)
    b.face('kerb',0xa5a299,m,R,g)
    if(!b.level){
      const nose=between(p,q,.13)
      b.face('paint',nosing,point(p,-r*.95,q.y+.002),point(nose,-r*.95,q.y+.002),
        point(nose,r*.95,q.y+.002),point(p,r*.95,q.y+.002))
      if(lip){
        const front=between(p,q,-.009)
        b.face('paint',nosing,point(front,-r*.95,q.y-lip),point(front,-r*.95,q.y+.002),
          point(front,r*.95,q.y+.002),point(front,r*.95,q.y-lip))
      }
    }
  }
  return true
}
