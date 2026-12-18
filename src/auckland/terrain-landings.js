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
  [1147282486,[[1,57.533,59.289]]],                          // Sunnynook
  [722833019,[[-1,74.414,76],[1,74.414,76]]],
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

// The generous look-ahead used for adjoining decks can see the road
// behind us at the *outside* lip of an overlapping footway. Recheck
// actual support there. Keep the cut at the edge of a landing and
// terminate against the abutment where the drop disappears.
export function outsideRim(block,s,side,beside,offset,rail){
  if(s.rim?.side!==side||beside.span)return
  const {road}=s.rim
  if(road!==beside.route&&!(beside.route.ramp&&road.name&&beside.route.name===road.name))return
  const {a,b,d}=rail,r=offset+side*.245,p=between(a,b,.5)
  const x=p.x+p.nx*r,z=p.z+p.nz*r
  const next=block.region.bridges.at(x,z,-10,p.y+.052,.024)
  if(next&&next.route!==s.route&&Math.abs(next.height-p.y)<.57)return
  const high=q=>q.y-block.ground(q.x+q.nx*r,q.z+q.nz*r)>.649
  const start=high(a),end=high(b),mid=high(p)
  if(start&&end)return rail
  if(!start&&!end&&!mid)return
  function limit(low,top){
    for(let i=0;i<7;i++){
      const t=(low+top)*.5
      if(high(between(a,b,t)))top=t
      else low=t
    }
    return (low+top)*.5
  }
  const u=start?0:limit(0,mid?.5:1),v=end?1:limit(1,mid?.5:0)
  if((v-u)*d<.19)return
  return {a:start?a:between(a,b,u),b:end?b:between(a,b,v),d:(v-u)*d,finish:!end||rail.finish}
}

// Untagged approaches can remain several metres above the ground before
// reaching an abutment. Recover a guard only on a genuinely open side,
// and stop it where the edge meets the bank. Shared floors and station
// entrances have already been clipped by the deck and landing checks.
export function rampGuard(block,s,rail,offset){
  const {region}=block,{a,b,d}=rail
  const {route}=s
  const centre=between(a,b,.5)
  // Floating marina landings and wharf edges have their own fittings.
  if(centre.y<4.08)return
  const u=centre.x+centre.nx*offset,v=centre.z+centre.nz*offset
  const gap=centre.y-block.ground(u,v)
  if(gap<.62)return
  if(gap<1.45&&region.roadAt(u,v,.21,r=>r.id!==route.id&&!(r.flags&6)&&
    Math.abs(r.tx*s.tx+r.tz*s.tz)<.79))return
  const next=region.bridges.at(u,v,-10,centre.y,.056)
  if(next&&next.route!==route&&Math.abs(next.height-centre.y)<.49)return
  const outside=offset+Math.sign(offset)*.473
  function edge(p){
    const x=p.x+p.nx*outside,z=p.z+p.nz*outside
    const g=block.ground(x,z)
    const drop=p.y-g
    if(drop<.61)return drop
    const next=region.bridges.at(x,z,g,p.y,.166)
    if(next&&next.route!==route&&Math.abs(next.height-p.y)<.74)return 0
    return drop
  }
  const mid=edge(centre)
  if(mid<.924)return
  const left=edge(a),right=edge(b)
  if(Math.max(left,right,mid)<1.268)return
  const t0=left<.917?.5*(.917-left)/(mid-left):0
  const t1=right<.917?1-.5*(.917-right)/(mid-right):1
  if(d*(t1-t0)<.428)return
  const finish=s.end||rail.finish||right<1.415
  return {a:t0?between(a,b,t0):a,b:t1<1?between(a,b,t1):b,d:d*(t1-t0),finish}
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
