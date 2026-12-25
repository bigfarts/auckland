import {bridgePoint,level} from './crossing.js'
import {clamp,mix} from './world.js'
import {timetable,install,departures,timeRange} from './motorway-jobs.js'
import {MotorwayQueue} from './motorway-queue.js'

// A traversal of the road graph owns a single lane of traffic. Lane
// identifiers are ordered from the left verge towards the median.
// Longitudinal phase is measured in travel seconds. Vehicles keep their
// identity, spacing and direction when the mesh streams into another sheet.
const key=(i,j)=>i*65536+j
const wing=1597
const central=new Set([623894434,623894429])
const dual=new Set([670223637,77452179,623894430,119983816,183732426])
const spanIds=[-7,-6,-5,-4]
const turn=dir=>dir===1?-623894429:-623894434
const gate=new Map([
  // Original truss and the two outer box girders of the Harbour Bridge.
  [670223637,[-7]],[-7,[183732426]],[623894434,[-6]],[-6,[turn(1)]],
  [119983816,[-4]],[-4,[204746301,204746304]],[623894429,[-5]],[-5,[turn(-1)]],
  [-623894434,[77452181]],[-623894429,[623894431]],
  [77452179,[623894434]],[623894430,[623894429]]
])
function smooth(a){
  const t=clamp(a,0,1)
  return t*t*(3-2*t)
}
// The clip-on starts widening 88 m before the abutment. The ramp
// centreline is 5.66 m east of the left-hand through lane by the join.
// Meet its bearing and radius without moving through traffic sideways.
function slip(d){
  if(d>=91)return 0
  const t=clamp(d>37?(91-d)/54:(37-d)/37,0,1)
  const [x,y,u,v]=d>37?[0,3.529,0,2.97]:[3.529,5.667,2.035,3.444]
  return mix(x,y,t*t*(3-2*t))+t*(1-t)*((1-t)*u-t*v)
}
function bridge(s,lane,routing=false){
  const id=lane.road.id
  const north=id===-7||id===-6
  const outer=id===-7||id===-4
  const d=north?s:wing-s
  const r=(north?-1:1)*(outer?(lane.ix?10.393:14.216):(lane.ix?1.594:4.632))+(routing?slip(d):0)
  const [x,z]=bridgePoint(d,r)
  const y=level(d,r)
  const slope=(level(d,r+.1)-level(d,r-.1))*5*(north?-1:1)
  return {x,y,z,slope,cover:false}
}
function trackOffset(lane,p){
  if(central.has(Math.abs(lane.road.id)))return (lane.ix?.25:.75)*p.half*lane.road.sign
  const n=lane.road.count
  const centre=p.half-(lane.ix+.5)*p.lane
  const even=(1-(lane.ix+.5)*2/n)*p.half
  return mix(even,centre,clamp(1-Math.abs(n*p.lane-p.half*2)*.56,0,1))
}
function at(r,a){
  const {map,route}=r
  const u=r.sign===1?a:route.length-a
  const count=route.count
  let i=clamp(Math.floor(u/route.length*(count-1)),0,count-2)
  const pos=route.first
  const pick=n=>map.station(pos+n)
  let p=pick(i),q=pick(i+1)
  while(i>0&&p.len>u){q=p;p=pick(--i)}
  while(i<count-2&&q.len<u){p=q;q=pick(++i+1)}
  const t=clamp((u-p.len)/(q.len-p.len),0,1)
  return {p,q,t}
}
function raw(lane,d){
  const r=lane.road
  if(r.span)return bridge(d,lane)
  const {p,q,t}=at(r,d)
  const u=trackOffset(lane,p),v=trackOffset(lane,q)
  const x=mix(p.x+p.nx*u,q.x+q.nx*v,t)
  const z=mix(p.z+p.nz*u,q.z+q.nz*v,t)
  const y=mix(p.y+p.bank*u,q.y+q.bank*v,t)+.052
  return {x,y,z,slope:mix(p.bank,q.bank,t)*r.sign,cover:!!(p.roof&&q.roof)}
}
function aligned(lane,d){
  const p=raw(lane,d)
  for(const i of [0,1]){
    const correction=lane.shifts[i]
    if(!correction)continue
    const away=i?lane.length-d:d
    const amount=smooth(1-away/Math.min(lane.length,13.7+11.27*correction.width))
    p.x+=amount*correction.x
    p.z+=amount*correction.z
    p.y+=amount*correction.y
  }
  return p
}
function position(job,d){
  const l=job.lane||job
  if(job.exit&&job.lane&&d>wing-91)return bridge(d,l,true)
  if(!l.fromLane)return aligned(l,d)
  const w=smooth((d-l.length*.5)/l.blend+.5)
  if(!w)return aligned(l.fromLane,d)
  if(w===1)return aligned(l.toLane,d)
  const a=aligned(l.fromLane,d),b=aligned(l.toLane,d)
  a.x=mix(a.x,b.x,w);a.y=mix(a.y,b.y,w);a.z=mix(a.z,b.z,w);a.slope=mix(a.slope,b.slope,w)
  return a
}
export function pointOnLane(job,s){
  const length=job.lane?.length??job.length
  if(s<0&&job.prev)return position(job.prev,Math.max(0,(job.prev.lane?.length??job.prev.length)+s))
  if(s>length&&job.next)return position(job.next,Math.min(job.next.lane?.length??job.next.length,s-length))
  return position(job,clamp(s,0,length))
}
function meet(a,b){
  const u=a.end,v=b.start
  if(a.next||b.prev)return
  const dx=v.x-u.x,dz=v.z-u.z,dy=v.y-u.y
  const delta=Math.hypot(dx,dz)
  if(delta>3.921||Math.abs(dy)>1.28)return
  const weight=clamp(a.length/(a.length+b.length),.311,.689)
  const shift=f=>({x:dx*f,y:dy*f,z:dz*f,width:delta*Math.abs(f)})
  a.shifts[1]=shift(weight)
  b.shifts[0]=shift(weight-1)
  a.next=b;b.prev=a
}

// Ordered bipartite matching at a join. In particular the lane that
// continues through a diverge cannot cross a neighbouring exit lane.
function join(arms){
  const a=arms.out,b=arms.in
  if(!a.length||!b.length)return
  const p=a[0].end,q=raw(a[0],Math.max(0,a[0].length-1.66))
  const nx=p.z-q.z,nz=q.x-p.x
  const cross=(u,v)=>nx*(u.x-v.x)+nz*(u.z-v.z)
  a.sort((u,v)=>cross(v.end,u.end))
  b.sort((u,v)=>cross(v.start,u.start))
  const rows=a.length+1,cols=b.length+1
  const cost=new Float32Array(rows*cols),record=new Uint8Array(cost.length)
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    if(!i&&!j)continue
    const k=i*cols+j
    let best=1e6,op=0
    if(i&&j){
      const current=a[i-1],target=b[j-1]
      const x=current.end,z=target.start
      const incoming=raw(current,Math.max(0,current.length-1.28)),outgoing=raw(target,Math.min(1.28,target.length))
      const cos=(x.x-incoming.x)*(outgoing.x-z.x)+(x.z-incoming.z)*(outgoing.z-z.z)
      if(cos>.05&&current.road.targets.includes(target.road.id)){
        best=cost[k-cols-1]+Math.hypot(x.x-z.x,x.z-z.z,(x.y-z.y)*3)
        op=3
      }
    }
    if(i&&cost[k-cols]+2.32<best){best=cost[k-cols]+2.32;op=1}
    if(j&&cost[k-1]+2.32<best){best=cost[k-1]+2.32;op=2}
    cost[k]=best;record[k]=op
  }
  let i=a.length,j=b.length
  while(i+j){
    const op=record[i*cols+j]
    if(op===3)meet(a[i-1],b[j-1])
    if(op&1)i--
    if(op&2)j--
    if(!op)break
  }
}

export function linkGraph(map){
  const links=new Map()
  const add=(id,route,sign=1)=>{
    const span=!route
    const count=span||dual.has(id)||central.has(Math.abs(id))?2:route.lanes
    const length=span?wing:route.length
    const road={id,map,sign,route,span,count,length,targets:gate.get(id)||route?.next||[],lanes:[]}
    for(let ix=0;ix<count;ix++){
      const lane={road,ix,length,shifts:[null,null],next:null,prev:null}
      lane.start=raw(lane,0)
      lane.end=raw(lane,length)
      road.lanes.push(lane)
    }
    links.set(id,road)
  }
  for(const r of map.routes.values()){
    if(r.k!==1||r.lanes<1)continue
    add(r.id,r)
    if(central.has(r.id))add(-r.id,r,-1)
  }
  for(const id of spanIds)add(id,null)
  const joints=new Map()
  for(const road of links.values()){
    const code=road.targets.join(',')
    if(!code)continue
    if(!joints.has(code)){
      const successors=road.targets.flatMap(id=>links.get(id)?.lanes??[])
      joints.set(code,{out:[],in:successors})
    }
    joints.get(code).out.push(...road.lanes)
  }
  for(const arms of joints.values())join(arms)
  return links
}

// Some motorway graph endpoints continue through the middle of a city
// junction. End the motorway trip at the last managed cross-section.
// Interior legs, including the short links across a seam, remain continuous.
function terminal(map,job,enter){
  let gap=0
  while(job){
    const {route,sign}=job.lane.road
    if(!route)break
    if(route.endAt>route.startAt){
      const first=enter===(sign>0)
      const i=first?route.startAt:route.endAt
      if(i!==(first?0:route.count-1)){
        const d=map.station(route.first+i).len
        gap+=first?d:route.length-d
      }
      break
    }
    gap+=job.lane.length
    job=enter?job.next:job.prev
  }
  return gap
}

export class Flow{
  constructor(map,payload=map.journeys){
    this.map=map
    this.links=linkGraph(map)
    const lanes=this.lanes=Array.from(this.links.values()).flatMap(r=>r.lanes)
    const {signature}=timetable(this.links,lanes)
    this.journeys=install(lanes,signature,payload)
    for(const journey of this.journeys){
      journey.entry=terminal(map,journey.first,true)
      journey.leave=journey.length-terminal(map,journey.last,false)
    }
    this.queue=new MotorwayQueue(pointOnLane)
    const clip=this.links.get(-4).lanes[0]
    for(const job of clip.jobs)if(job?.next?.lane.shelly){
      clip.exit??=job
      job.exit=clip.exit
    }
    this.cells=new Map()
    // Spatial index references road chunks, not the vehicle population.
    // Visiting a new place only needs the nearby time intervals.
    for(const r of this.links.values()){
      if(r.choices.every(q=>!q.load))continue
      const split=Math.ceil(r.length/126)
      for(let i=0;i<split;i++){
        const a=i*r.length/split,b=(i+1)*r.length/split
        const mid=raw(r.lanes[0],.5*(a+b))
        const k=key(Math.floor(mid.x/240),Math.floor(mid.z/240))
        if(!this.cells.has(k))this.cells.set(k,[])
        this.cells.get(k).push({road:r,a,b,x:mid.x,z:mid.z})
      }
    }
    this.active=[]
  }
  seek(x,z,range=655){
    this.x=x;this.z=z;this.range=range
    this.active=[]
    const radius=range+118
    for(let i=Math.floor((x-radius)/240);i<=Math.floor((x+radius)/240);i++)
      for(let j=Math.floor((z-radius)/240);j<=Math.floor((z+radius)/240);j++)
        for(const q of this.cells.get(key(i,j))||[]){
          if((q.x-x)**2+(q.z-z)**2>radius*radius)continue
          for(const lane of q.road.choices)if(lane.load)this.active.push(timeRange(lane,q.a,q.b))
        }
    return this.active.length
  }
  reserve(x,y,z){
    this.queue.reserve(this.active,x,y,z)
  }
  yieldToWalker(clock,dt){
    this.queue.prepare(dt)
  }
  positions(clock,visit){
    const radius=this.range**2
    const emit=(uid,job,t,s,speed)=>{
      const p=pointOnLane(job,s)
      const d2=(p.x-this.x)**2+(p.z-this.z)**2
      if(d2>radius)return d2
      const approach=Math.min(job.s0+s-job.journey.entry,job.journey.leave-job.s0-s)
      if(approach>=1.6)visit(uid,p,job,s,d2,approach,speed)
      return d2
    }
    if(this.queue.holds.size&&this.queue.dt>0)
      departures(this.active,clock,(uid,job,t,s)=>this.queue.observe(uid,job,t,s))
    this.queue.update(emit,this.range)
    departures(this.active,clock,(uid,job,t,s)=>this.queue.accept(uid,job,t,s,emit))
  }
}
