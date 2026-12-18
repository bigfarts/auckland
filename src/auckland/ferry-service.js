import {gateList,hullFor,shorePoint} from './ferry-slips.js'
import {voyage,motion,wrap} from './ferry-motion.js'
import {seawayAt,seawayBlocked} from './seaway-access.js'
import {overlook} from './ferry-seaway.js'
import {passengerBlocked,passengerLevel,promenade} from './ferry-passenger-access.js'
import {edgeAt,ferryPoint,ferryLocal,plateLevel} from './quay-ferries.js'

const clamp=(t,a,b)=>Math.min(b,Math.max(a,t))

// One placement drives geometry, collision and the transformation of a
// standing passenger. x,z refer to the stern in the model, the centre
// in the public map record. Keep the stairs on the same side on arrival.
export function position(route,leg,second){
  const f=route.f,sample=motion(route,leg,second)
  const {x,z,r,gate,speed}=sample
  const c=Math.cos(r),s=Math.sin(r)
  const u=x-s*f.l*.5,v=z+c*f.l*.5
  const gap=gate?.gap??0
  const w=Math.min(1,speed*.17)
  const wave=w*(.023*Math.sin(second*1.442+u*.032)+.014*Math.sin(second*2.294+v*.041))
  const model={...f,x:u,z:v,c,s,r,y:f.y+wave,side:gate?.side??f.side,
    gap,heel:gap+(f.big?.45:.327),shore:gate?.y??f.y,stairSide:f.side,dynamic:true}
  const departing=gate===route.from
  const boarding=!!gate&&(departing?leg.pickup:leg.toPickup)!==false
  const alighting=!!gate&&(departing?leg.fromDropOff:leg.dropOff)!==false
  return {...leg,...sample,l:f.l,w:f.w*2,model,path:route,boarding,alighting}
}

function local(f,x,z){
  if(Math.abs(x-f.x)>42||Math.abs(z-f.z)>42)return
  const [u,d]=ferryLocal(f,x,z)
  if(d<.119||d>f.l+.245)return
  return {u,d,a:f.side*u-f.w,t:Math.abs(d-f.gate),edge:edgeAt(f,d)}
}
function onBoard(boat,x,z,plate=false,deck=0){
  const f=boat.model
  if(f.vehicle){
    if(Math.abs(x-boat.x)>30||Math.abs(z-boat.z)>30)return
    return seawayAt(f,...ferryLocal(f,x,z),deck,plate)
  }
  const p=local(f,x,z)
  if(!p)return
  const {u,d,a,t,edge}=p
  if(d<.33||d>f.l)return
  if(boat.berthed&&a>=-f.sill&&t<=f.open&&a<=(plate?f.heel:f.gap*.5))
    return {...p,y:plateLevel(f,a)}
  if(Math.abs(u)<=edge)return {...p,...passengerLevel(f,u,d,deck)}
}

export function vesselBlocked(boat,x,z,rider,deck=0){
  const f=boat.model
  if(f.vehicle){
    if(Math.abs(x-boat.x)>30||Math.abs(z-boat.z)>30)return false
    const riding=rider===boat.id
    return seawayBlocked(f,...ferryLocal(f,x,z),riding?deck:0,riding?boat.alighting:boat.boarding)
  }
  const p=local(f,x,z)
  if(!p)return false
  const {u,d,a,t,edge}=p,v=Math.abs(u)
  const obstacle=passengerBlocked(f,u,d,rider===boat.id?deck:0)
  if(obstacle!=null)return obstacle
  if(boat.berthed&&a>=-.481&&a<=f.heel+.03&&t<=f.open+.121){
    // The hinge stays open on a pickup-only or set-down-only call.
    // The midpoint is also the boundary used to attach a pedestrian.
    const mid=f.gap*.5,allowed=rider===boat.id?boat.alighting:boat.boarding
    return t>f.open-.221||!allowed&&Math.abs(a-mid)<.207
  }
  if(v>edge+.198)return false
  if(d<1.06||d>f.l-.377||v>edge-.344)return true
  if(d>f.aft-.207&&d<f.fore+.211&&v>f.aisle-.209)return true
  return false
}
function find(boats,x,z,rider,deck=0){
  if(rider!=null){
    const boat=boats.find(b=>b.id===rider)
    const p=boat&&onBoard(boat,x,z,false,deck)
    if(p)return {boat,...p}
  }
  for(const b of boats){
    if(Math.abs(x-b.x)>30||Math.abs(z-b.z)>30)continue
    const p=onBoard(b,x,z)
    if(p)return {boat:b,...p}
  }
}
function context(boat,gate,aboard){
  const {id,route,legId,name,from,to,departure,arrival,berthed}=boat
  const {scheduledDeparture,scheduledArrival,skipArrival,skipScheduledArrival,skipTo}=boat
  return {id,route,legId,name,from,to,departure,arrival,scheduledDeparture,scheduledArrival,
    berthed,gate,aboard,skipArrival,skipScheduledArrival,skipTo,
    canBoard:!!(!aboard&&boat.boarding),canLeave:!!(aboard&&boat.alighting),waiting:false,waitUntil:null}
}

export class FerryService{
  constructor(schedule,display,{vehicles=false}={}){
    this.vehicles=vehicles
    this.schedule=schedule
    this.display=display
    this.gates=[]
    this.active=[]
    this.previous=[]
    this.tracks=[]
    this.paths=new Map()
    this.lookup=new Map()
    this.reset()
    this.ready=Promise.resolve(schedule.ready).then(()=>{
      this.gates=gateList(schedule.stops,this.vehicles)
      for(const g of this.gates){
        const key=g.stop.id
        if(!this.lookup.has(key))this.lookup.set(key,[])
        this.lookup.get(key).push(g)
      }
      for(const leg of schedule.paths||[]){
        const path=this.path(leg)
        if(!path)continue
        if(this.lookup.get(leg.from.id)?.[1])this.path({...leg,fromSlot:1})
        if(this.lookup.get(leg.to.id)?.[1])this.path({...leg,toSlot:1})
        const {route,from,to}=leg
        const track=path.x.map((x,j)=>[x,path.z[j]])
        this.tracks.push({route,from,to,track,vehicle:!!leg.vehicle})
      }
      this.loaded=true
      return this
    }).catch(error=>{
      this.error=String(error)
      console.warn('Auckland ferry schedule unavailable',error)
      return null
    })
  }
  path(leg){
    if(leg.vehicle&&!this.vehicles)return
    const a=this.lookup.get(leg.from.id),b=this.lookup.get(leg.to.id)
    if(!a||!b)return
    const from=leg.vehicle?a.find(g=>g.vehicle):a[leg.fromSlot]||a[0]
    const to=leg.vehicle?b.find(g=>g.vehicle):b[leg.toSlot]||b[0]
    if(!from||!to)return
    const key=[leg.trackId,leg.route,leg.from.id,from.slot,leg.to.id,to.slot].join('/')
    if(!this.paths.has(key)){
      const hull=hullFor(leg,from,to)
      const f=hull.vehicle?hull:{...hull,decks:promenade(hull)}
      const path=voyage(leg.track,from,to,f,leg.route)
      this.paths.set(key,path)
    }
    return this.paths.get(key)
  }
  // Pickup-only stops stay out of both the departure offer and
  // the skip destination, including both halves of the layover.
  through(boat){
    if(boat.dropOff!==false&&(!boat.berthed||boat.alighting))return
    let dest=boat
    while(dest?.dropOff===false&&dest.nextLeg)dest=this.legs.get(dest.nextLeg)
    if(dest&&dest.dropOff!==false&&dest.id===boat.id&&this.path(dest)){
      boat.skipArrival=dest.arrival
      boat.skipScheduledArrival=dest.scheduledArrival
      boat.skipTo=dest.to
      boat.skipLeg=dest.legId
      boat.skipGate=this.path(dest).to
    }
  }
  tick(day,second,x,z){
    if(!this.loaded||!Number.isFinite(second)||!Number.isFinite(day))return false
    const days=Math.floor(second/86400)
    day+=days*86400000;second-=days*86400
    const changed=this.day!==day||this.second!==second
    const seek=this.x==null||Math.hypot(x-this.x,z-this.z)>6
    this.previous=this.active
    if(!changed&&!seek)return false
    this.x=x;this.z=z
    this.day=day;this.second=second
    const services=this.schedule.set(day,second)
    if(this.sailings!==this.schedule.sailings){
      this.sailings=this.schedule.sailings
      this.legs=new Map((this.sailings||[]).map(leg=>[leg.legId,leg]))
    }
    const next=[]
    for(const leg of services){
      const path=this.path(leg)
      if(!path)continue
      const b=position(path,leg,second)
      this.through(b)
      next.push(b)
    }
    this.active=next
    const visible=this.display?.update(next,second,x,z)
    return !!visible
  }
  floor(x,z){
    for(const b of this.active){
      const p=onBoard(b,x,z,true,b.id===this.rider?this.deck:0)
      if(p)return p.y
    }
    return null
  }
  blocked(x,z){
    for(const b of this.active)if(vesselBlocked(b,x,z,this.rider,this.deck))return true
    return false
  }
  label(x,z){
    const p=find(this.active,x,z,this.rider,this.deck)
    return p?'Ferry · '+p.boat.route+' · '+p.boat.name:null
  }
  nearest(x,z){
    let best,distance=8.35
    for(const g of this.gates){
      const a=x-g.x,b=z-g.z
      if(Math.abs(a)>distance||Math.abs(b)>distance)continue
      const d=Math.hypot(a,b)
      if(d<distance){best=g;distance=d}
    }
    return best
  }
  context(x,z){
    if(this.second==null)return null
    const here=find(this.active,x,z,this.rider,this.deck)
    if(here)return context(here.boat,here.boat.gate,true)
    const gate=this.nearest(x,z)
    if(!gate)return null
    for(const b of this.active){
      if(b.gate===gate&&b.pickup!==false&&this.second<=b.departure)return context(b,gate,false)
    }
    // At Kennedy Point many car sailings can intervene between two
    // Pine Harbour departures. Search the full upcoming window there.
    const limit=gate.stop.code==='9793'?Infinity:12
    const outgoing=this.schedule.departures(gate.stop.id,this.second,limit)
    const sailing=outgoing.find(leg=>this.path(leg)?.from===gate&&leg.departure>=this.second)
    const until=sailing?Math.max(sailing.start??0,sailing.departure-6,this.second):null
    const offer={...sailing}
    this.through(offer)
    return {...context(offer,gate,false),berthed:false,waiting:true,waitUntil:until}
  }
  toggle(x,z){
    const c=this.context(x,z)
    if(!c)return null
    if(c.canLeave){
      this.detach()
      return {...shorePoint(c.gate),aboard:false}
    }
    if(!c.canBoard)return null
    const boat=this.active.find(b=>b.legId===c.legId)
    if(!boat)return null
    const f=boat.model,spot=f.vehicle?overlook:{u:0,d:f.gate,deck:0}
    const [a,b]=ferryPoint(f,spot.u,spot.d)
    this.deck=spot.deck
    this.rider=boat.id
    this.previous=this.active
    return {x:a,z:b,y:this.floor(a,b)??f.y,r:f.r,aboard:true}
  }
  carry(x,z){
    const oldBoats=this.previous,here=find(oldBoats,x,z,this.rider,this.deck)
    this.previous=this.active
    if(!here){
      this.rider=null
      this.deck=0
      // If the gangplank lifts while the walker is on its shore end,
      // return them to the threshold of that same pier.
      for(const b of oldBoats){
        if(!b.gate||!onBoard(b,x,z,true))continue
        if(!this.active.some(q=>q.id===b.id&&q.gate===b.gate))
          return {...shorePoint(b.gate),yaw:0}
      }
      return null
    }
    const old=here.boat
    const boat=this.active.find(b=>b.id===old.id)
    if(!boat||boat.legId!==old.legId&&boat.legId!==old.skipLeg&&boat.from.id!==old.to.id){
      // On a time jump beyond the end of the service, finish on the
      // landing rather than dropping a passenger through the water.
      this.rider=null
      this.deck=0
      const gate=old.skipGate||old.gate||old.path.to
      return {...shorePoint(gate),yaw:0}
    }
    const f=boat.model
    let u=here.u,d=here.d
    this.deck=here.deck??0
    if(!boat.berthed){
      if(f.vehicle){
        if(d>f.l-.62){d=f.gate;u=f.lane}
      }else if(Math.abs(u)>edgeAt(f,d)-.394)u=Math.sign(u)*(edgeAt(f,d)-.487)
    }
    if(old.model.l!==f.l){
      u=clamp(u,-f.aisle+.287,f.aisle-.287)
      d=clamp(d,f.gate,f.fore)
    }
    const [a,b]=ferryPoint(f,u,d)
    this.rider=boat.id
    if(Math.hypot(a-x,b-z)>32)this.display?.update(this.active,this.second,a,b)
    return {x:a,z:b,y:this.floor(a,b)??f.y,yaw:wrap(old.r-f.r),r:f.r}
  }
  detach(){
    this.rider=null
    this.deck=0
    this.previous=[]
  }
  reset(){this.detach()}
}
