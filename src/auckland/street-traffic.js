import {intersects,halfLength} from './fleet.js'
import {alternateLane,conflictingSeed} from './terrain-approach.js'
import {gateGap,onRailway} from './streetscape-gate-clock.js'
import {clamp,mix,hash,noise} from './world.js'
import {streetsNear,routePart,along,selectTurn,aspect,junctionState} from './junctions.js'

const distance=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2
const cell=(x,z)=>Math.floor(x/32)*32768+Math.floor(z/32)
const braking=3.29
// Work backwards from the roads that cross the simulation boundary.
// A car may leave a cul-de-sac, but cannot choose a dead end as a
// through route or circulate forever inside an isolated turning head.
function throughRoutes(links,centre,radius){
  const work=[]
  for(const e of links.values()){
    if(distance(centre,e.b)>(radius+27)**2){
      work.push(e)
      e.through=true
    }
    for(const t of e.tips)(t.next.parents??=[]).push(e)
  }
  for(let i=0;i<work.length;i++){
    const road=work[i]
    for(const e of road.parents||[]){
      if(!e.through){e.through=true;work.push(e)}
    }
  }
  for(const e of links.values()){
    e.tips=e.tips.filter(t=>t.next.through)
    e.sum=e.tips.reduce((s,t)=>s+t.weight,0)
    if(e.flags&64&&e.b.control?.circle){
      const ring=e.b.control
      for(const t of e.tips){
        if(t.next.flags&64)continue
        ;(ring.exits??=[]).push(t.next)
      }
    }
  }
}
const fleet=[2,3,0,4,2,3,1,3,5,4,5,2,6,0,1,4]
function extend(world,car){
  let span=-car.s
  for(const part of car.path)span+=part.length
  while(span<61&&car.path.length<46){
    const last=car.path.at(-1)
    const road=last.next
    if(!road)break
    const next=routePart(world,road,selectTurn(road,car.id))
    car.path.push(next)
    span+=next.length
  }
}
function sample(car,d=0){
  let s=car.s+d
  if(s<0&&car.past)return along(car.past,car.past.length+s)
  for(const part of car.path){
    if(s<part.length)return along(part,s)
    s-=part.length
  }
  return car.path.at(-1).points.at(-1)
}
function spatial(cars){
  const cells=new Map()
  for(const c of cars){
    const k=cell(c.at.x,c.at.z)
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push(c)
  }
  return cells
}
function neighbours(c,cells,watcher){
  const found=[]
  const {x,z,y}=c.at
  if((watcher.x-x)**2+(watcher.z-z)**2<47**2&&Math.abs(watcher.y-y)<9.4)found.push(watcher)
  const key=cell(x,z)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const list=cells.get(key+i*32768+j)
    if(!list)continue
    for(const p of list)if(c!==p&&distance(p.at,c.at)<31.9**2&&Math.abs(p.at.y-y)<9.)found.push(p)
  }
  return found
}
// Reserve intersections in the order of approach. Both directions of
// straight traffic share a phase. Turning traffic waits for a clear gap.
function rightOfWay(cars,time){
  const requests=new Map()
  for(const c of cars){
    c.gap=Infinity
    const active=c.path[0]
    let target=active.e.desired*c.factor
    let s=-c.s,waiting=false
    const zone=active.e.a.control
    if(zone&&!zone.split&&active.e.internal&&active.e.b.control===zone){
      if(!requests.has(zone.key))requests.set(zone.key,[])
      requests.get(zone.key).push({c,arc:active,d:-c.s-1,weight:-100-c.s})
    }
    for(const arc of c.path){
      const e=arc.e,j=e.b
      const corner=s+e.span
      if(corner>59)break
      target=Math.min(target,Math.sqrt((arc.maximum*c.factor)**2+2*braking*Math.max(0,corner)))
      const d=s+arc.stop,centre=s+arc.centre
      if(e.crossing&&centre> -4.33&&d<47){
        const movement=aspect(time+j.offset,e.axis)
        const phase=j.gate&&!movement||j.gate&&movement===1&&d>c.speed*c.speed/(2*braking)+.55
        if(phase&&d>=-.00001)c.gap=Math.min(c.gap,d)
        if(e.hold&&d>=-.06&&c.released!==j.k){
          c.gap=Math.min(c.gap,d)
          if(d<.37&&c.speed<.61){
            if(c.stopped!==j.k){c.stopped=j.k;c.waitUntil=time+.92}
            if(time>c.waitUntil)c.released=j.k
          }
        }
        if(j.branch&&d<19.41&&(!phase||d<-.00001)&&!waiting){
          const committed=d<-.00001
          const arrival=d/Math.max(1.83,c.speed)
          waiting=!committed
          if(waiting&&c.front!==e.zone){
            c.front=e.zone;c.arrived=time
          }
          const wait=waiting&&d<1?Math.max(0,time-c.arrived-6)*.093:0
          const weight=committed?d-94:arrival+(e.yieldTo?3.47:0)+(arc.turn>.45?.74:0)-wait
          const q={c,arc,d,weight}
          if(!requests.has(e.zone))requests.set(e.zone,[])
          requests.get(e.zone).push(q)
        }
      }
      s+=arc.length
    }
    c.target=target
  }
  for(const queue of requests.values()){
    if(queue.length===1)continue
    queue.sort((a,b)=>a.weight-b.weight||a.c.id-b.c.id)
    const active=[]
    for(const q of queue){
      const e=q.arc.e
      let blocked=false
      if(q.d>=-.00001)for(const first of active){
        const r=first.arc.e
        if(q.c===first.c||r===e)continue
        if(!e.circle&&Math.abs(first.arc.turn)<.48&&Math.abs(q.arc.turn)<.48&&
           (Math.abs(r.tx*e.tx+r.tz*e.tz)>.88))continue
        blocked=true
        break
      }
      if(blocked)q.c.gap=Math.min(q.c.gap,q.d)
      else active.push(q)
    }
  }
}
// Test the future path against cars and the walker, including the Y
// coordinate. A person on the footpath above a cutting is out of the way.
function drive(c,watcher,cells){
  const near=neighbours(c,cells,watcher)
  c.closest=near.filter(p=>p!==watcher&&p.id>c.id&&distance(p.at,c.at)<16**2)
  let gap=c.gap
  let speed=c.target
  const stride=2.7
  let b=c.at
  if(near.length)for(let d=0;d<=34&&d<gap+7;d+=stride){
    const a=b
    b=sample(c,d+stride)
    const dx=b.x-a.x,dz=b.z-a.z
    const length=dx*dx+dz*dz
    if(length<.000001)break
    for(const p of near){
      const person=p===watcher,pos=person?p:p.at
      const t=((pos.x-a.x)*dx+(pos.z-a.z)*dz)/length
      if(t<-.1||t>1.12)continue
      const dist=d+t*stride
      if(!person&&dist<.34)continue
      const off=(pos.x-a.x-t*dx)**2+(pos.z-a.z-t*dz)**2
      if(off>(person?2.92:2.43)**2||Math.abs(pos.y-mix(a.y,b.y,t))>1.58)continue
      // Leave extra space while passing someone close to the edge line.
      if(person&&dist<15)speed=Math.min(speed,4.84)
      if(off>(person?1.314:2.049)**2)continue
      const headway=person?5.92:6.543
      const open=dist-headway
      if(person||p.speed<.44)gap=Math.min(gap,open)
      else{
        const alignment=(dx*p.tx+dz*p.tz)/stride
        if(alignment<.52&&dist<9.4&&p.id>c.id)continue
        const lead=Math.max(0,alignment*p.speed)
        speed=Math.min(speed,Math.max(0,lead+(open-.882*c.speed)*.656))
        gap=Math.min(gap,open+lead*lead/(2*braking))
      }
    }
  }
  c.safe=Math.max(0,gap)
  c.wanted=Math.min(speed,Math.sqrt(2*braking*c.safe))
}
function advance(car,world,dt){
  const diff=car.wanted-car.speed
  const accel=clamp(diff/Math.max(.001,dt),-5.41,2.25)
  const delta=Math.min(Math.max(0,car.speed*dt+accel*.5*dt*dt),car.safe)
  car.speed=clamp(car.speed+accel*dt,0,car.safe<=.045?0:23)
  car.brake=accel<-.36||car.speed<1.17
  car.s+=delta;car.mileage+=delta
  car.safe-=delta
  while(car.s>=car.path[0].length){
    const old=car.past=car.path.shift()
    car.s-=old.length
    if(!old.next)return false
    if(!car.path.length)car.path.push(routePart(world,old.next,selectTurn(old.next,car.id)))
    extend(world,car)
  }
  car.at=sample(car)
  return true
}
function pose(c){
  const p=c.at
  const a=sample(c,-1.366),b=sample(c,1.366)
  const forward=Math.max(.03,Math.hypot(b.x-a.x,b.z-a.z))
  c.tx=(b.x-a.x)/forward;c.tz=(b.z-a.z)/forward
  c.yaw=Math.atan2(c.tx,c.tz)
  c.pitch=Math.atan2(clamp((b.y-a.y)/forward,-.264,.264),1)
  c.y=Math.max(p.y-.041,(a.y+b.y)*.5)
  c.roll=(a.bank+b.bank)*.5
}

// The phase controller, turn radius and headway determine the drive.
// Check the swept envelopes again before committing a frame. Closely
// spaced staggered junctions and merging filter lanes share pavement even
// where the source data uses different intersection IDs.
function remember(c,dt){
  const saved=c.before??={}
  saved.at=c.at;saved.y=c.y;saved.tx=c.tx;saved.tz=c.tz;saved.kind=c.kind
  saved.s=c.s;saved.past=c.past;saved.mileage=c.mileage
  saved.path=c.s+c.speed*dt+2*dt*dt>=c.path[0].length?c.path.slice():null
  c.held=false
}
function pause(c){
  const old=c.before
  if(c.held||c.mileage===old.mileage)return false
  c.past=old.past;c.s=old.s;c.mileage=old.mileage
  if(old.path)c.path=old.path
  c.at=old.at
  c.speed=0;c.brake=true;c.wanted=0;c.safe=0
  c.held=true
  pose(c)
  return true
}
function closeToPerson(c,p){
  const u=p.x-c.at.x,v=p.z-c.at.z
  if(u*u+v*v>10.9||Math.abs(c.y-p.y)>1.6)return false
  return Math.abs(u*c.tx+v*c.tz)<halfLength(c.kind)+.305&&Math.abs(v*c.tx-u*c.tz)<1.259
}
function protect(cars,person){
  for(const c of cars)if(closeToPerson(c,person)&&!closeToPerson(c.before,person))pause(c)
  for(let tries=0;tries<=cars.length;tries++){
    let changed=false
    for(const a of cars)for(const b of a.closest||[]){
      if(!b.before||b.gone||a.held&&b.held||!intersects(a,b))continue
      const keepA=!intersects(a,b.before)
      const keepB=!intersects(a.before,b)
      if(keepA&&(!keepB||a.speed>b.speed))changed=pause(b)||changed
      else if(keepB)changed=pause(a)||changed
      else{
        changed=pause(b)||changed
        changed=pause(a)||changed
      }
    }
    if(!changed)break
  }
}
export class StreetTraffic{
  constructor(world,quality=1){
    this.world=world
    this.radius=quality===0?242:quality===2?392:342
    this.cars=[]
    this.ids=new Set()
    this.cx=Infinity;this.cz=Infinity
    this.nextSeed=this.nextThink=-Infinity
  }
  add(e,s,id,forced=false){
    if(!e.tips.length||this.ids.has(id))return
    const next=forced?e.tips[0].next:selectTurn(e,id)
    const arc=routePart(this.world,e,next)
    if(s>=arc.length||s<0)return
    const at=along(arc,s)
    if(onRailway(this.gates,at))return
    if(!forced&&(distance(at,this)>(this.radius+56)**2||this.cars.some(c=>distance(c.at,at)<7.69**2)))return
    const factor=.819+noise(id,78)*.198
    const speed=Math.min(arc.maximum,arc.e.desired)*factor
    const c={id,s,at,speed,kind:fleet[id%fleet.length],path:[arc],factor,mileage:s,brake:false,safe:Infinity,wanted:speed}
    extend(this.world,c)
    if(this.alternating&&conflictingSeed(c,this.cars))return
    if(!forced){
      let gap=-s
      for(const part of c.path){
        if(gap>29)break
        if(part.e.a.control?.circle&&gap<4||part.e.crossing&&gap+part.stop<3.7)return
        gap+=part.length
      }
    }
    const end=c.path.at(-1)
    if(!forced&&!end.next&&c.path.reduce((a,b)=>a+b.length,0)-s<36)return
    pose(c)
    if(this.cars.some(q=>intersects(c,q)))return
    if(distance(at,this)<11&&closeToPerson(c,{x:this.x,z:this.z,y:this.world.terrain(this.x,this.z)}))return
    this.cars.push(c)
    this.ids.add(id)
  }
  // Start with a light, two-way stream and a few vehicles near the west
  // stop lines. Positions are measured along the live links in both spaces.
  plan(x,z,time){
    this.x=x;this.z=z
    const d=Math.hypot(x-this.cx,z-this.cz)
    if(d<77)return
    const reset=d>218
    this.cx=x;this.cz=z
    const g=streetsNear(this.world,x,z,this.radius+126)
    this.links=g.links
    this.nodes=g.nodes
    this.alternating=false
    for(const e of this.links.values())if(e.single){this.alternating=true;break}
    throughRoutes(this.links,this,this.radius)
    const kept=[]
    this.ids.clear()
    if(!reset)for(const c of this.cars){
      if(distance(this,c.at)>(this.radius+47)**2)continue
      const old=c.path[0],e=this.links.get(old.e.key)
      const next=old.next&&this.links.get(old.next.key)
      if(!e||!next)continue
      c.path=[routePart(this.world,e,next)]
      c.s=Math.min(c.s,c.path[0].length-.0001)
      extend(this.world,c)
      kept.push(c);this.ids.add(c.id)
    }
    this.cars=kept
    if(reset){
      this.nextSeed=time
    }
    this.sources=[]
    let capacity=0
    for(const e of this.links.values()){
      if(!e.tips.length||e.span<.56)continue
      const inside=e.near,outer=e.far
      if(distance(inside,this)>this.radius**2&&distance(outer,this)>(this.radius+42)**2)continue
      const busy=e.k===3?49:e.k===4?65:e.k===5?96:260
      const pitch=(e.flags&128?1:1.56)*busy
      const rank=hash(e.a.x+e.b.z,e.b.x-e.a.z,e.id^e.b.k)
      const interval=pitch*(.776+.467*noise(rank,15834))
      const offset=noise(rank,712)
      const first=e.a.branch?4:0
      const incoming=(this.x-inside.x)*e.tx+(this.z-inside.z)*e.tz
      const extent=(this.radius-22)**2-distance(inside,this)+incoming**2
      if(extent>0){
        const entry=incoming-Math.sqrt(extent)
        const exit=incoming+Math.sqrt(extent)
        capacity+=Math.max(0,Math.min(exit,e.span+e.tail)-Math.max(entry,0))/pitch
        // One source per inbound crossing of the perimeter. Consecutive
        // split ways must not each produce another queue of vehicles.
        if(entry>=-1&&entry<e.span+e.tail+1.2){
          const delay=interval/e.desired
          // Set an inlet back from a roundabout or stop line. Starting
          // a vehicle beyond its give-way point invalidates reservations.
          let from=e,start=clamp(entry,.011,e.span-.01)
          for(let k=0;k<18&&from.b.control&&start>from.span+from.tail-from.limit-7;k++){
            const prev=from.a.in.filter(t=>t.through&&t.a!==from.b&&t.tips.some(p=>p.next===from))
              .sort((a,b)=>b.tx*from.tx+b.tz*from.tz-a.tx*from.tx-a.tz*from.tz)[0]
            if(!prev)break
            start=Math.max(0,prev.span-12.56)
            from=prev
          }
          if(!this.sources.some(s=>s.e===from))this.sources.push({e:from,s:start,delay,at:time+delay*offset,rank,serial:1})
        }
      }
      if(!reset&&distance(inside,this)<(this.radius-88)**2)continue
      for(let i=0;(i+offset)*interval<e.span;i++){
        const s=(i+offset)*interval
        if(s<first||e.b.branch&&s>e.span-3.92)continue
        this.add(e,s,hash(rank,i,11785))
      }
    }
    this.capacity=clamp(Math.ceil(capacity*1.29),13,207)
    this.nextThink=-Infinity
  }
  frame(x,y,z,time,dt,emit){
    junctionState.value=time
    this.x=x;this.z=z
    if(time>=this.nextSeed){
      const before=this.cars.length
      for(const source of this.sources||[]){
        if(time<source.at||this.cars.length>=this.capacity)continue
        source.at=time+source.delay*(.696+.697*noise(time,source.rank,165))
        if(distance(this,source.e.near)>186**2)this.add(source.e,source.s,hash(source.rank,source.serial++,749))
      }
      if(before!==this.cars.length)this.nextThink=-Infinity
      this.nextSeed=time+1
    }
    if(time>=this.nextThink||!this.walker||distance(this.walker,this)>.75**2){
      this.walker={x,y,z}
      for(const c of this.cars)extend(this.world,c)
      rightOfWay(this.cars,time)
      if(this.alternating)alternateLane(this.cars,time)
      if(this.gates?.length)for(const c of this.cars)
        c.gap=Math.min(c.gap,gateGap(this.gates,c,sample,halfLength(c.kind)))
      const cells=spatial(this.cars)
      for(const c of this.cars)drive(c,this.walker,cells)
      this.nextThink=time+.072
    }
    let n=0,visible=0
    for(const c of this.cars){
      if(dt)remember(c,dt)
      if(distance(c.at,this)>(this.radius+91)**2||dt&&!advance(c,this.world,dt)){
        this.ids.delete(c.id)
        c.gone=true
        continue
      }
      this.cars[n++]=c
      pose(c)
    }
    this.cars.length=n
    if(dt)protect(this.cars,{x,y,z})
    for(const c of this.cars){
      const d=distance(c.at,this)+(y-c.at.y)**2
      if(d>(this.radius-18)**2)continue
      emit(c,d)
      visible++
    }
    return visible
  }
}
