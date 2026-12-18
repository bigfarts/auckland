// Space-time routing on the individual lanes of the motorway survey.
// At a merge the two sources share the departure window on the road
// beyond it. At an exit we use a single upstream car for either branch.
// There is no live vehicle array for the whole city.
import {hash,noise,clamp} from './world.js'

export const headway=1.93,period=31
export const cycle=headway*period
const slot=tick=>(tick%period+period)%period
const origin=lane=>hash(lane.road.id,lane.ix,1417)
function vertex(){return {in:[],out:[],visited:0,mask:0}}
function nominal(lane){
  const r=lane.road
  const k=r.count>1?lane.ix/(r.count-1):.3
  return clamp((r.route?.speed||80)*(.792+.115*k)/3.6,7.458,27.23)
}
// The minimum-distance matching in flow.js establishes the one-to-one
// lanes. Bring orphaned merges and exit lanes up to their closest gate.
function connect(links,lanes){
  const reversing=new Map()
  for(const r of links.values()){
    for(const to of r.targets){
      if(!reversing.has(to))reversing.set(to,[])
      reversing.get(to).push(r)
    }
  }
  for(const l of lanes){
    l.v=nominal(l)
    l.from=vertex()
    l.jobs=Array(period).fill(null)
    l.load=0
    l.uid=origin(l)
  }
  for(const l of lanes)l.to=l.next?.from||vertex()
  for(const l of lanes)for(const end of [false,true]){
    if(end?l.next:l.prev)continue
    const point=end?l.end:l.start
    const candidates=end?l.road.targets.map(id=>links.get(id)):reversing.get(l.road.id)
    if(!candidates?.length)continue
    const shelly=!end&&l.road.id===204746304
    let peer,cost=shelly?7:4.24
    for(const r of candidates){
      if(!r)continue
      for(const other of r.lanes){
        const through=end?other.prev:other.next
        if(!through)continue
        const p=end?other.start:other.end
        const d=Math.hypot(point.x-p.x,point.z-p.z,(point.y-p.y)*5)
        if(d<cost){cost=d;peer=other}
      }
    }
    if(!peer)continue
    if(end)l.to=peer.from
    else l.from=peer.to
    if(shelly){
      // The extra width is upstream on the clip-on, not on the ramp.
      l.shelly=true
      continue
    }
    const a=end?peer.start:peer.end
    const b=peer.shifts[+!end]
    const x=a.x+(b?.x||0)-point.x,z=a.z+(b?.z||0)-point.z
    l.shifts[+end]={x,z,y:a.y+(b?.y||0)-point.y,width:Math.hypot(x,z)}
  }
  const vertices=new Set()
  for(const l of lanes){
    l.from.out.push(l)
    l.to.in.push(l)
    vertices.add(l.from)
    vertices.add(l.to)
  }
  // At every join, even during a speed change, entering and leaving
  // vehicles agree on a physical speed and the same metre of asphalt.
  for(const v of vertices){
    const members=v.in.concat(v.out)
    v.speed=members.reduce((s,l)=>s+l.v,0)/members.length
  }
  for(let pass=0;pass<5;pass++)for(const l of lanes){
    const a=l.from,b=l.to
    a.speed=Math.min(a.speed,Math.sqrt(b.speed*b.speed+5.17*l.length))
    b.speed=Math.min(b.speed,Math.sqrt(a.speed*a.speed+4.11*l.length))
  }
  return vertices
}
function root(v){
  while(v.parent){
    if(v.parent.parent)v.parent=v.parent.parent
    v=v.parent
  }
  return v
}
// Integrate elapsed time along the shortest edges first. If two routes
// reach the same vertex we can absorb the phase residual on the longest
// edge in the loop. No arbitrary waiting or snapping at short on-ramps.
function clocks(vertices,lanes){
  for(const l of lanes){
    l.v0=l.from.speed;l.v1=l.to.speed
    l.target=2*l.length/(l.v0+l.v1)
  }
  for(const l of [...lanes].sort((a,b)=>a.target-b.target)){
    const a=root(l.from),b=root(l.to)
    if(a!==b){a.parent=b;l.tree=true}
  }
  for(const v of vertices){
    if(v.phase!==undefined)continue
    const frontier=[v]
    v.phase=noise((v.out[0]||v.in[0]).uid,1749)
    while(frontier.length){
      const u=frontier.pop()
      for(const dir of [1,-1])for(const road of dir===1?u.out:u.in){
        if(!road.tree)continue
        const q=dir===1?road.to:road.from
        if(q.phase!==undefined)continue
        const t=u.phase+dir*road.target/headway
        q.phase=t-Math.floor(t)
        frontier.push(q)
      }
    }
  }
  // A long, uninterrupted two-or-more-lane section can also carry
  // a gradual change to an adjacent lane. These choices share their
  // entry and exit gates with the physical lanes. Speed is interpolated
  // between the two lane tangents, position between surveyed offsets.
  for(const l of [...lanes]){
    const r=l.road
    if(r.span||r.count<2||r.length<Math.max(74,4.65*l.v))continue
    for(const dx of [-1,1]){
      const q=r.lanes[l.ix+dx]
      if(!q||q.to===l.to||q.from===l.from)continue
      const v0=l.from.speed,v1=q.to.speed
      const target=2*l.length/(v0+v1)
      if(Math.abs(v1-v0)>target*3)continue
      const c={from:l.from,to:q.to,v0,v1,target,fromLane:l,toLane:q,
        length:l.length,road:r,ix:l.ix,uid:hash(l.uid,q.uid,419814),v:.5*(v0+v1),
        jobs:Array(period).fill(null),load:0,blend:Math.min(l.length*.842,Math.max(64,l.v*4.37))}
      c.from.out.push(c)
      c.to.in.push(c)
      lanes.push(c)
    }
  }
  for(const l of lanes){
    const du=l.to.phase-l.from.phase
    l.step=Math.round(l.target/headway-du)
    if((du+l.step)*headway<l.target*.771)l.step++
    l.duration=(du+l.step)*headway
    l.speed=l.length/l.duration
    // Hermite distance as a function of seconds. Positive velocity on
    // the segment and C1 continuity through merging carriageways.
    l.dd=(3*l.speed-2*l.v0-l.v1)/l.duration
    l.jerk=(l.v1+l.v0-2*l.speed)/(l.duration*l.duration)
  }
}
export const travel=(lane,t)=>t*(lane.v0+t*(lane.dd+t*lane.jerk))
export function timeAt(lane,s){
  if(s<=0)return 0
  if(s>=lane.length)return lane.duration
  let t=s/lane.speed
  for(let k=0;k<3;k++){
    t+=(s-travel(lane,t))/(lane.v0+t*(2*lane.dd+3*t*lane.jerk))
  }
  return t
}


export function timetable(links,lanes){
  const vertices=connect(links,lanes)
  clocks(vertices,lanes)
  let signature=9345645
  for(const r of links.values())r.choices=[]
  for(let i=0;i<lanes.length;i++){
    const l=lanes[i]
    l.index=i
    l.road.choices.push(l)
    signature=hash(l.uid,l.step+31*l.from.in.length+1069*l.to.out.length,signature)
  }
  return {vertices,signature}
}

// A route plan stores only an entry slot and a run of lane indices.
// Expand it once, leaving per-frame work proportional to the visible
// distance. No vehicle can reserve the same gate as another at a merge.
export function install(lanes,signature,bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  if(view.getUint32(0,true)!==signature)throw Error('Mismatched motorway network and journey plan')
  const journeys=[]
  let cursor=4
  const word=()=>{
    const t=view.getUint16(cursor,true)
    cursor+=2
    return t
  }
  while(cursor<view.byteLength){
    let tick=word(),n=word(),d=0,previous=null
    const journey={}
    for(let i=0;i<n;i++){
      const lane=lanes[word()]
      const gate=slot(tick)
      if(lane.from.mask&(1<<gate)||previous&&previous.lane.to!==lane.from)throw Error('Conflicting motorway journey')
      lane.from.mask|=1<<gate
      const job=lane.jobs[gate]={lane,journey,start:tick,shift:(tick+lane.from.phase)*headway,s0:d,prev:previous,next:null}
      if(previous)previous.next=job
      else{
        journey.seed=hash(lane.uid,tick,16767)
        journey.first=job
      }
      previous=job
      lane.load++
      d+=lane.length
      tick+=lane.step
    }
    const end=previous.lane.to
    if(end.mask&(1<<slot(tick))||end.out.length||journey.first.lane.from.in.length)throw Error('Invalid end of motorway journey')
    end.mask|=1<<slot(tick)
    journey.last=previous
    journey.length=d
    journeys.push(journey)
  }
  return journeys
}

export function timeRange(lane,lo,hi){
  const a=timeAt(lane,lo),b=timeAt(lane,hi)
  const phase=lane.from.phase*headway
  return {lane,lo,hi,early:b+phase+.344,late:a+phase-.344}
}

export const identity=(job,rotation)=>hash(job.journey.seed,rotation,11173)
export const drift=id=>(noise(id,201)-.5)*.674
export function departures(active,clock,visit){
  for(const part of active){
    const {lane,early,late,lo,hi}=part
    const a=Math.ceil((clock-early)/headway)
    const b=Math.floor((clock-late)/headway)
    for(let i=a;i<=b;i++){
      const job=lane.jobs[slot(i)]
      if(!job||job.journey.length<56)continue
      const rotation=(i-job.start)/period
      const id=identity(job,rotation)
      const t=clock-job.shift-rotation*cycle-drift(id)
      if(t<0||t>=lane.duration)continue
      const s=travel(lane,t)
      if(s>=lo&&s<hi)visit(id,job,t,s)
    }
  }
}
