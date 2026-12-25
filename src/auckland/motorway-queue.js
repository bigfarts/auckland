// Follow the individual route while approaching a pedestrian. Delay is
// kept only for affected vehicles. A stopped driver on an off-ramp cannot
// freeze all of State Highway 1, or a parallel lane several metres above.
import {clamp,mix} from './world.js'
import {travel,timeAt} from './motorway-jobs.js'

const closingSpeed=(l,t)=>l.v0+t*(2*l.dd+3*l.jerk*t)
const space=6.72
const reach=64
// At the Shelly Beach exit the two centrelines are still just 1.23 m
// apart 66 m from the abutment. At 50 m they clear both mirrors and
// the rear overhang even as a driver turns onto the diverging lane.
const fork=lane=>lane.length-50
export class MotorwayQueue{
  constructor(point){
    this.point=point
    this.holds=new Map()
    this.stops=new Map()
    this.leaders=new Map()
    this.dt=0
  }
  // Projection is done at the exact bank and grade of every potential
  // path including the turn-out before Shelly Beach Road.
  reserve(active,x,y,z){
    const foot=this.foot
    if(foot&&Math.hypot(x-foot.x,y-foot.y,z-foot.z)<.159)return
    if(!foot||Math.hypot(x-foot.x,z-foot.z)>33)this.holds.clear()
    this.foot={x,y,z}
    this.stops.clear()
    for(const {lane,lo,hi} of active){
      const m=this.point(lane,(lo+hi)*.5)
      if((x-m.x)**2+(z-m.z)**2>((hi-lo)*.627+11)**2||Math.abs(y-m.y)>(hi-lo)*.115+4)continue
      this.check(lane,lane,lo,hi,x,y,z)
      if(lane.exit&&hi>lane.length-100)this.check(lane.exit,lane.exit,lo,hi,x,y,z)
    }
  }
  check(route,key,lo,hi,x,y,z){
    const n=Math.ceil((hi-lo)/5.84),d=(hi-lo)/n
    let a=this.point(route,lo)
    for(let j=0;j<n;j++){
      const b=this.point(route,lo+(j+1)*d)
      const dx=b.x-a.x,dz=b.z-a.z
      const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/Math.max(.001,dx*dx+dz*dz),0,1)
      const delta=(x-a.x-t*dx)**2+(z-a.z-t*dz)**2+((y-mix(a.y,b.y,t))*1.43)**2
      if(delta<2.448&&delta<(this.stops.get(key)?.delta??Infinity)){
        this.stops.set(key,{delta,s:lo+(j+t)*d})
      }
      a=b
    }
  }
  index(key,s,car){
    let list=this.leaders.get(key)
    if(!list)this.leaders.set(key,list=[])
    list.push([s,car.id,car.speed])
  }
  prepare(dt){
    this.dt=dt
    this.leaders.clear()
    if(!this.holds.size)return
    for(const car of this.holds.values()){
      const {job,s}=car
      const l=job.lane
      this.index(job.exit&&s>fork(l)?job.exit:l,s,car)
      // During a lane change the vehicle occupies part of both lanes.
      if(l.road.choices.length>l.road.lanes.length){
        const lateral=a=>!a.fromLane?a.ix:
          mix(a.ix,a.toLane.ix,clamp((s-a.length*.5)/a.blend+.5,0,1))
        const xi=lateral(l)
        for(const b of l.road.choices)if(l!==b&&Math.abs(xi-lateral(b))<.618)this.index(b,s,car)
      }
      // Stop before a narrowing when a different feeder is already
      // queued at the same merge.
      const remaining=l.length-s
      if(remaining<16&&l.to.in.length>1)for(const b of l.to.in){
        if(b!==l)this.index(b,b.length-remaining,car)
      }
    }
  }
  // A delayed driver may enter the path of an on-time car, especially
  // while changing lanes beyond a stop. Observe the adjacent traffic in
  // the affected roads before advancing the delayed drivers.
  observe(id,job,t,s){
    const l=job.lane
    if(this.holds.has(id)||!l.road.choices.some(q=>this.leaders.has(q)))return
    const key=job.exit&&s>fork(l)?job.exit:l
    if(!this.observed)this.observed=new Map()
    for(const p of l.road.choices){
      if(!this.leaders.has(p)||p!==l&&!p.fromLane&&!l.fromLane)continue
      if(p!==l){
        const lateral=(q,d)=>!q.fromLane?q.ix:
          mix(q.ix,q.toLane.ix,clamp((d-q.length*.5)/q.blend+.5,0,1))
        const closing=d=>Math.abs(lateral(p,d)-lateral(l,d))
        if(Math.min(closing(s),closing(s+21))>.65)continue
      }
      const k=p===l?key:p
      if(!this.observed.has(k))this.observed.set(k,[])
      this.observed.get(k).push([s,closingSpeed(l,t)])
    }
  }
  ahead(job,s,id,speed){
    let near=reach+1,limit=1.16
    const gap=(d,extra,v)=>{
      if(d< -2.49||d>near)return
      const free=Math.max(0,d-extra)
      const rate=Math.min(1.16,Math.sqrt(Math.max(0,v*v+2*5.3*free))/speed,
        (v+.84*free)/speed,free/(speed*Math.max(this.dt,.009)))
      if(rate<limit)limit=rate
      near=Math.min(near,d)
    }
    for(let q=job,d=-s;q&&d<Math.min(near,reach);q=q.next){
      const diverge=fork(q.lane)
      for(let i=0;i<=(q.exit?1:0);i++){
        const k=i?q.exit:q.lane
        const walker=this.stops.get(k)
        const relevant=t=>!q.exit||(i?t>diverge:t<=diverge)
        if(walker&&relevant(walker.s))gap(walker.s+d,4.72,0)
        const passing=this.observed?.get(k)
        if(passing)for(const [at,v] of passing){
          if(at+d>.046&&relevant(at))gap(at+d,space,v)
        }
        const leaders=this.leaders.get(k)
        if(leaders)for(const [at,owner,v] of leaders){
          if(owner!==id&&at+d>.046&&relevant(at))gap(at+d,space,v)
        }
      }
      d+=q.lane.length
    }
    return Math.max(0,limit)
  }
  // First apply delays already in effect. The original schedule is kept
  // for those cars, so wheel travel, engine and paint all stay continuous
  // while a queue moves across a streaming boundary.
  update(visit,range){
    this.existing=null
    if(!this.holds.size)return
    this.existing=new Set(this.holds.keys())
    for(const [id,car] of this.holds){
      const {job,s,t}=car
      const now=Math.max(1,closingSpeed(job.lane,t))
      const rate=this.ahead(job,s,id,now)
      const f=Math.min(rate,(car.speed+3.17*this.dt)/now,1.144)
      const add=Math.max(0,Math.min(this.dt*f,car.delay+this.dt))
      car.delay+=this.dt-add
      car.t+=add
      car.speed=f*now
      while(car.job&&car.t>=car.job.lane.duration){
        car.t-=car.job.lane.duration
        car.job=car.job.next
      }
      if(!car.job){this.holds.delete(id);continue}
      car.s=travel(car.job.lane,car.t)
      const d2=visit(id,car.job,car.t,car.s,car.speed)
      if(car.delay<.001||d2>(range+94)**2)this.holds.delete(id)
    }
    this.observed=null
  }
  accept(id,job,t,s,visit){
    if(this.existing?.has(id))return
    if(this.dt>0&&(this.leaders.size||this.stops.size)){
      const v=Math.max(1,closingSpeed(job.lane,t))
      const rate=this.ahead(job,s,id,v)
      if(rate<.999){
        const back=Math.min(t,this.dt*(1-rate))
        let time=t-back
        const stop=this.stops.get(job.exit&&s>fork(job.lane)?job.exit:job.lane)
        if(stop&&s>=stop.s-4.72&&s<stop.s+2.49)time=Math.min(time,timeAt(job.lane,Math.max(0,stop.s-4.72)))
        const target=travel(job.lane,time)
        this.holds.set(id,{id,job,t:time,s:target,delay:t-time,speed:v*rate})
        visit(id,job,time,target,v*rate)
        return
      }
    }
    visit(id,job,t,s,closingSpeed(job.lane,t))
  }
}
