// Auckland Transport timetable. All times in this module are local
// service-day seconds, including departures after midnight such as 24:05.
// Geographic distances follow the exact rail centre polylines in metres.
import {Strand,allocateRegional} from './train-terminus.js'

export const unitLength=72.03
export const regionalDimensions={diesel:18.51,coach:20.377,cafe:20.377,driving:15.856}
export const regionalLength=regionalDimensions.diesel+regionalDimensions.coach*3+regionalDimensions.driving
const border=s=>s==='north'||s==='south'
const clamp=(x,l,r)=>Math.max(l,Math.min(r,x))
const ramp=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)}
const day=86400
const clock=t=>{
  const m=(Math.floor(t/60)%1440+1440)%1440
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
}
const dateKey=t=>new Date(t).toISOString().slice(0,10).replaceAll('-','')
const key=(x,z)=>Math.floor(x/90)*4096+Math.floor(z/90)
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/\bmt\b/g,'mount').replace(/\bave\b/g,'avenue').replace(/\b(?:train|station|road|rd)\b/g,'').replace(/[^a-z0-9]/g,'')

function bracket(values,x){
  let i=0,j=values.length-1
  while(i+1<j){
    const k=(i+j)>>1
    if(values[k]<=x)i=k
    else j=k
  }
  return i
}

// Constant tangential acceleration on short distance intervals. The
// velocity at each knot is shared by both neighbours. Slower services
// stretch elapsed time so speed and acceleration stay within bounds.
class Segment{
  constructor([from,to,nodes,velocities],coords){
    this.from=from
    this.to=to
    const path=this.path=nodes.map(i=>coords[i])
    let length=0
    for(let i=1;i<path.length;i++)length+=distance(path[i-1],path[i])
    this.length=length
    this.step=length/(velocities.length-1)
    const v=this.velocity=Float64Array.from(velocities,n=>n*.01)
    const times=this.times=new Float64Array(velocities.length)
    for(let i=1;i<times.length;i++)times[i]=times[i-1]+this.step*2/(v[i-1]+v[i])
    this.duration=times[times.length-1]
    this.cruises=new Map()
  }
  pace(seconds){
    if(this.duration>=seconds-.3)return this
    if(this.cruises.has(seconds))return this.cruises.get(seconds)
    // Spend padding in the timetable coasting at a lower speed. Simply
    // slowing the whole curve would also slow acceleration and leave a
    // train crawling through a throat after the road was due to clear.
    const at=Object.create(this),v=this.velocity
    const times=at.times=new Float64Array(v.length)
    let lo=0,hi=31
    for(let j=0;j<18;j++){
      const cap=(lo+hi)*.5
      let total=0,previous=Math.min(cap,v[0])
      for(let k=1;k<v.length;k++){
        const next=Math.min(cap,v[k])
        total+=this.step*2/(previous+next)
        previous=next
      }
      if(total>seconds)lo=cap
      else hi=cap
    }
    const u=at.velocity=Float64Array.from(v,x=>Math.min(hi,x))
    for(let k=1;k<u.length;k++)times[k]=times[k-1]+this.step*2/(u[k-1]+u[k])
    at.duration=times.at(-1)
    this.cruises.set(seconds,at)
    return at
  }
  move(local,available,result){
    const scale=this.duration/available,t=clamp(local*scale,0,this.duration)
    const i=bracket(this.times,t),dt=t-this.times[i]
    const v=this.velocity[i],g=this.velocity[i+1]
    const velocity=v+(g-v)*dt/(this.times[i+1]-this.times[i])
    result.s=i*this.step+(velocity+v)*.5*dt
    result.speed=velocity*scale
  }
  when(distanceM,available){
    const d=clamp(distanceM,0,this.length)
    const i=Math.min(this.velocity.length-2,Math.floor(d/this.step))
    const v=this.velocity[i],g=this.velocity[i+1]
    const r=d-i*this.step
    const speed=Math.sqrt(Math.max(0,v*v+(g*g-v*v)*r/this.step))
    return (this.times[i]+2*r/Math.max(1e-9,speed+v))*available/this.duration
  }
}

class Route{
  constructor([line,direction,units,route,sides,before,after],coords,parts,labels){
    this.line=line
    this.direction=direction
    this.units=units
    this.length=units?unitLength*units:regionalLength
    this.half=this.length*.5
    this.sides=sides
    this.legs=route.map(i=>parts[i])
    this.calls=[this.legs[0].from,...this.legs.map(a=>a.to)]
    this.destination=labels[this.calls.at(-1)][0]
    this.origin=labels[this.calls[0]][0]
    this.enter=border(this.calls[0])
    this.leave=border(this.calls.at(-1))
    this.stops=[0]
    const path=this.path=before.slice(0,-1).map(i=>coords[i])
    const start=path.length
    let chain=0
    for(const e of this.legs){
      for(let i=0;i<e.path.length-1;i++)path.push(e.path[i])
      this.stops.push(chain+=e.length)
    }
    this.end=chain
    if(after.length)for(const i of after)path.push(coords[i])
    else path.push(this.legs.at(-1).path.at(-1))
    const d=this.chain=new Float64Array(path.length)
    for(let i=start;i>0;i--)d[i-1]=d[i]-distance(path[i-1],path[i])
    for(let i=start+1;i<path.length;i++)d[i]=d[i-1]+distance(path[i-1],path[i])
    this.low=d[0];this.high=d.at(-1)
  }
  // x,z use NZTM grid axes. y is NZVD terrain profile height, prior to
  // adding the running rail's variable lift through level crossings.
  point(s,out={}){
    const p=this.path,d=this.chain,i=bracket(d,s)
    const a=p[i],b=p[i+1],length=d[i+1]-d[i],f=(s-d[i])/length
    const x=b.x-a.x,z=b.z-a.z
    out.x=a.x+f*x;out.y=a.y+(b.y-a.y)*f;out.z=a.z+f*z
    out.tx=x/length;out.tz=z/length
    out.mask=a.mask
    return out
  }
  // Lookup only on the operating alignment. Terminal extension vertices
  // are used by the bogies but must not activate adjacent road barriers.
  closest(x,z,radius=13,first=0,limit=this.path.length-1){
    let best=radius*radius,at=null
    const d=this.chain
    for(let i=first;i<limit;i++){
      if(d[i+1]<-this.half||d[i]>this.end+this.half)continue
      const a=this.path[i],b=this.path[i+1]
      const dx=x-a.x,dz=z-a.z
      if(Math.abs(dx)>radius+49||Math.abs(dz)>radius+49)continue
      const u=b.x-a.x,v=b.z-a.z
      const t=clamp((dx*u+dz*v)/(u*u+v*v),0,1)
      const gap=(dx-u*t)**2+(dz-v*t)**2
      if(gap>=best)continue
      best=gap
      at={s:d[i]+t*(d[i+1]-d[i]),distance:Math.sqrt(gap),y:a.y+t*(b.y-a.y),mask:a.mask}
    }
    return at
  }
}

class Service{
  constructor(id,[pattern,times,dwell,adjust],routes,publicCalls){
    this.id=id
    this.route=routes[pattern]
    this.times=times
    this.adjust=adjust
    // Public permissions are separate from physical door openings.
    // Te Huia has both drop-off-only and pickup-only stops in Auckland.
    this.publicCalls=publicCalls
    const {calls,enter,leave}=this.route
    const rows=publicCalls?.map(([code,,,,pickup,dropOff])=>({code,pickup,dropOff}))
    const at=code=>rows?.find(r=>r.code===code)
    this.pickup=calls.map((code,j)=>!border(code)&&j<calls.length-1&&!!(at(code)?.pickup??!enter))
    this.dropOff=calls.map((code,j)=>!border(code)&&!!(at(code)?.dropOff??(!leave||j===0)))
    this.arrive=times.map((t,i)=>t-dwell[i])
    this.start=this.arrive[0]
    this.end=times.at(-1)+(this.route.leave?0:32)
    this.duration=times.slice(1).map((t,j)=>this.arrive[j+1]-times[j])
    this.curves=this.route.legs.map((e,i)=>e.pace(this.duration[i]))
  }
  itinerary(labels,offset){
    const result=[]
    const {route}=this
    const add=(code,station,platform,seconds,pickup,dropOff,index)=>{
      const scheduledSeconds=offset+seconds
      const call={code,station,platform,scheduledSeconds,scheduled:clock(scheduledSeconds),
        pickup:!!pickup,dropOff:!!dropOff,mapped:index>=0}
      if(index>=0){
        const {x,z}=route.point(route.stops[index])
        Object.assign(call,{station:labels[code][0],platform:labels[code][1],x,z})
      }
      result.push(call)
    }
    if(this.publicCalls){
      for(const row of this.publicCalls)add(...row,route.calls.indexOf(row[0]))
    }else route.calls.forEach((code,j)=>{
      if(!border(code))add(code,...labels[code],this.times[j]+(this.adjust[j]||0),this.pickup[j],this.dropOff[j],j)
    })
    return result
  }
  move(t,out={}){
    const route=this.route
    const index=this.callIndex(t)
    const held=index!==-1
    let next
    if(held){
      next=index
      out.s=route.stops[index]
      out.speed=0
      const opening=ramp(1.63,4.08,t-this.arrive[index])
      const closing=index===this.times.length-1?1:ramp(3.72,6.36,this.times[index]-t)
      out.doors=Math.min(opening,closing)
      out.side=route.sides[index]
    }else{
      const i=bracket(this.times,t)
      next=i+1
      this.curves[i].move(t-this.times[i],this.duration[i],out)
      out.s+=route.stops[i]
      out.doors=0
      out.side=0
    }
    out.next=next
    out.stop=held?route.calls[index]:null
    out.route=route
    out.id=this.id
    out.trip=this
    out.seconds=t
    return out
  }
  callIndex(t){
    if(t<=this.times[0])return this.route.enter?-1:0
    if(t>=this.times.at(-1))return this.route.leave?-1:this.times.length-1
    const next=bracket(this.times,t)+1
    return t>=this.arrive[next]?next:-1
  }
  // Inverse movement law for closure warnings, including stops between
  // the train and a crossing. A train held on the site keeps it closed.
  when(s,depart=false){
    const {stops,end,legs}=this.route
    if(s<0)return this.start
    if(s>end)return this.end
    const i=bracket(stops,s)
    if(Math.abs(s-stops[i])<.0001)return depart?this.times[i]:this.arrive[i]
    return this.times[i]+this.curves[i].when(s-stops[i],this.duration[i])
  }
}

export class Timetable{
  constructor(data){
    if(data.version!==1)throw Error('Unknown Auckland timetable')
    const {labels,points,legs,patterns,trips,calendar,weekly,schedules}=data
    this.labels=labels
    this.calendar=calendar
    this.weekly=weekly
    const coords=points.map(([x,z,y,mask])=>({x:x*.001,y:y*.001,z:z*.001,mask}))
    const parts=legs.map(e=>new Segment(e,coords))
    this.routes=patterns.map(p=>new Route(p,coords,parts,labels))
    const returnRoute=this.routes.find(r=>!r.units&&r.calls[0]==='9241')
    if(data.strand&&returnRoute)this.strand=new Strand(data.strand,coords,returnRoute,regionalDimensions.diesel)
    this.services=trips.map((r,id)=>new Service(id,r,this.routes,data.publicCalls?.[id]))
    this.schedules=schedules
    this.visible=[]
    this.byName=new Map()
    this.byStop=new Map()
    this.cells=new Map()
    this.gates=new Map()
    this.stamp=NaN
    this.now=0
    for(const [code,[name]] of Object.entries(labels)){
      const k=normalize(name)
      if(!this.byName.has(k))this.byName.set(k,[])
      this.byName.get(k).push(code)
    }
    // Compact runs of vertices in each 90 m cell. A crossing entering
    // view only needs adjacent spans, even on a very long through line.
    this.span=0
    for(const route of this.routes){
      const {path,chain}=route
      let prior=null,list
      for(let i=0;i<path.length;i++){
        const p=path[i],id=key(p.x,p.z)
        if(i>0)this.span=Math.max(this.span,chain[i]-chain[i-1])
        if(prior!==id){
          if(!this.cells.has(id))this.cells.set(id,[])
          list=this.cells.get(id)
          list.push(route,Math.max(0,i-1),i)
          prior=id
        }
        list[list.length-1]=Math.min(path.length-1,i+1)
      }
    }
  }
  serviceDay(midnight){
    const d=new Date(midnight)
    const stamp=dateKey(midnight)
    const id=this.calendar[stamp]??this.weekly[d.getUTCDay()]
    return this.schedules[id]
  }
  // A 00:10 arrival may belong to the previous evening's train.
  buildDay(midnight){
    const byStop=new Map(),active=[],rows=[]
    for(let offset=-day;offset<=day;offset+=day){
      const serviceDateUTC=midnight+offset*1000
      const published=Object.hasOwn(this.calendar,dateKey(serviceDateUTC))
      for(const i of this.serviceDay(serviceDateUTC)){
        const trip=this.services[i],route=trip.route
        if(offset<0&&trip.end+offset< -7200)continue
        const row={trip,offset,start:trip.start+offset,end:trip.end+offset,state:{},published}
        rows.push(row)
        if(offset<=0)active.push(row)
        for(let j=0;j<route.calls.length;j++){
          const code=route.calls[j]
          if(border(code))continue
          if(!byStop.has(code))byStop.set(code,[])
          byStop.get(code).push({row,j,t:trip.times[j]+offset,arrival:trip.arrive[j]+offset})
        }
      }
    }
    for(const list of byStop.values()){
      list.sort((a,b)=>a.t-b.t)
      // Keep a set on the platform through a routine reversal. A
      // through train or another platform call interrupts the layover.
      for(let i=1;i<list.length;i++){
        const p=list[i-1],q=list[i],a=p.row,b=q.row
        const first=a.trip.route,last=b.trip.route
        if(q.j||p.j!==first.calls.length-1||a===b||first.units!==last.units||
          q.t-p.t>(last.units?1800:4800)||b.start<a.end)continue
        const u=first.point(first.end),v=last.point(0)
        if(u.tx*v.tx+u.tz*v.tz>-.988)continue
        b.previous=a
        b.start=a.end
        q.arrival=last.calls[0]==='9241'&&this.strand?.reserve(b)?b.available:a.end
        a.following=b
      }
    }
    // Assign a set number once per linked run. When the crew changes
    // ends, the order of the sets and the pantograph car both reverse.
    const free=new Float64Array(95).fill(-Infinity)
    rows.sort((a,b)=>a.start-b.start)
    allocateRegional(rows)
    for(const row of rows){
      const {route,id}=row.trip
      const cars=row.sets=[]
      if(!route.units)continue
      if(row.previous){
        for(const set of row.previous.sets)cars.unshift({id:set.id,cab:2-set.cab})
        continue
      }
      let until=row
      while(until.following)until=until.following
      for(let i=0;i<route.units;i++){
        let index=(id*23+i*51+7)%free.length
        for(let j=0;j<free.length&&free[index]>row.start;j++)index=(index+1)%free.length
        free[index]=until.end
        cars.push({id:index,cab:route.direction?2:0})
      }
    }
    return {stamp:midnight,byStop,active}
  }
  schedule(midnight){
    Object.assign(this,this.pendingDay?.stamp===midnight?this.pendingDay:this.buildDay(midnight))
    this.pendingDay=null
  }
  set(midnight,seconds){
    if(seconds>=day||seconds<0){
      const shift=Math.floor(seconds/day)
      midnight+=shift*day*1000
      seconds-=shift*day
    }
    if(this.stamp!==midnight)this.schedule(midnight)
    this.now=seconds
    const visible=this.visible
    visible.length=0
    for(const row of this.active){
      if(row.start>seconds||row.end<=seconds)continue
      const state=row.trip.move(seconds-row.offset,row.state)
      state.sets=row.sets
      if(!row.trip.route.units)state.rake=row.rake
      if(row.shunt){state.shunt=null;state.awaiting=false}
      state.held=!!row.previous&&state.next===0
      if(state.held){
        state.doors=ramp(3.72,6.36,row.trip.times[0]+row.offset-seconds)
        if(row.shunt)this.strand.position(row,state,seconds)
      }
      row.trip.route.point(state.s,state)
      visible.push(state)
    }
    return visible
  }
  nearby(x,z,radius){
    for(let i=Math.floor((x-radius)/90);i<=Math.floor((x+radius)/90);i++)
      for(let j=Math.floor((z-radius)/90);j<=Math.floor((z+radius)/90);j++)
        if(this.cells.has(4096*i+j))return true
    return false
  }
  codes(name){
    const code=String(name).trim().replace(/^(\d+)-[0-9a-f]+$/i,'$1')
    return Object.hasOwn(this.labels,code)?[code]:this.byName.get(normalize(name))||[]
  }
  departures(name,platform=null,count=3,arrivals=false){
    return this.departuresAt(this.stamp,this.now,name,platform,count,arrivals)
  }
  // Away from the tracks the renderer sleeps. Read the current clock
  // without moving a visible train, a passenger or a crossing barrier.
  departuresAt(dateUTC,now,name,platform=null,count=3,arrivals=false,details=false){
    const codes=this.codes(name)
    if(!codes.length||count<=0||!Number.isFinite(dateUTC)||!Number.isFinite(now))return []
    if(this.stamp!==dateUTC&&this.pendingDay?.stamp!==dateUTC)this.pendingDay=this.buildDay(dateUTC)
    const {byStop}=this.stamp===dateUTC?this:this.pendingDay
    const list=[]
    for(const code of codes){
      const [station,face]=this.labels[code]
      if(platform!=null&&String(platform)!==face)continue
      let found=0
      for(const {row,j,t,arrival} of byStop.get(code)||[]){
        if(t<now)continue
        const {trip,offset,published}=row,{route,id}=trip
        if(!arrivals&&!trip.pickup[j])continue
        const scheduledSeconds=t+(trip.adjust[j]||0)
        list.push({line:route.line,id,station,platform:face,destination:route.destination,code,
          eta:arrival-now,departure:t-now,scheduled:clock(scheduledSeconds),scheduledSeconds,
          serviceDateUTC:dateUTC+offset*1000,dateUTC,published,direction:route.direction,
          pickup:trip.pickup[j],dropOff:trip.dropOff[j],
          origin:route.origin,terminus:j===route.calls.length-1,call:j})
        if(++found>=count)break
      }
    }
    const result=list.sort((a,b)=>a.departure-b.departure).slice(0,count)
    if(details)for(const row of result){
      const trip=this.services[row.id]
      row.calls=trip.itinerary(this.labels,(row.serviceDateUTC-dateUTC)*.001)
    }
    return result
  }
  crossing(x,z){
    const id=Math.round(4*x)*1048576+Math.round(4*z)
    if(!this.gates.has(id)){
      if(this.gates.size>420)this.gates.clear()
      const radius=12+this.span*.5,map=new Map()
      for(let i=Math.floor((x-radius)/90);i<=Math.floor((x+radius)/90);i++){
        for(let j=Math.floor((z-radius)/90);j<=Math.floor((z+radius)/90);j++){
          const local=this.cells.get(4096*i+j)
          if(!local)continue
          for(let k=0;k<local.length;k+=3){
            const route=local[k],prior=map.get(route)
            const at=route.closest(x,z,12,local[k+1],local[k+2])
            if(at&&!(at.mask&3)&&(!prior||at.distance<prior.distance))map.set(route,at)
          }
        }
      }
      for(const [route,at] of map)map.set(route,at.s)
      this.gates.set(id,map)
    }
    return this.gates.get(id)
  }
  approach(x,z,lookAhead=33){
    const map=this.crossing(x,z)
    if(!map.size)return null
    let chosen=null
    for(const {start,end,offset,trip} of this.active){
      if(start>this.now+lookAhead||end<this.now-16)continue
      const route=trip.route,s=map.get(route)
      if(s==null)continue
      const eta=trip.when(s-route.half)+offset-this.now
      if(eta>lookAhead)continue
      const clear=trip.when(s+route.half,true)+offset-this.now
      if(clear< -15)continue
      const v=trip.move(this.now-offset)
      const next={eta,clear,id:trip.id,line:route.line,speed:v.speed}
      if(!chosen||chosen.clear< -2&&clear>chosen.clear||eta<chosen.eta&&clear>=0)chosen=next
    }
    return chosen
  }
}
