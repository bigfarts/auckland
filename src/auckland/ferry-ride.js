import {home,toRegion,toVilla} from './archive.js'
import {ServiceClock,serviceTime} from './service-clock.js'

const pad=n=>String(n).padStart(2,'0')
function sailingTime(seconds){
  const m=Math.floor(seconds/60)
  return pad((Math.floor(m/60)%24+24)%24)+':'+pad((m%60+60)%60)
}
export const portName=stop=>stop?.name?.replace(/\s+(?:SeaLink\s+)?(?:Ferry Terminal|Wharf)(?: (?:Pier )?\d+)?$/i,'')||'the wharf'
const colours=['#07657b','#f3fdff']

// Display only actions that can actually be taken at the current gate.
// Times are Auckland service seconds, including values after midnight.
export function ferryAction(c,second){
  if(!c)return null
  const to=portName(c.skipTo??c.to),line=c.route||'Ferry'
  const arrival=c.skipArrival??c.arrival
  const target=c.gate?.stop||c.to
  const call={line,colours,legId:c.legId}
  if(c.aboard){
    if(c.canLeave)return {...call,kind:'leave',title:'Get off at '+portName(target)}
    if((!c.berthed||c.skipArrival!=null)&&arrival>second)return {...call,kind:'skip',time:arrival+1,
      title:'Skip to '+to,
      description:'Advance Auckland time to arrival at '+to}
    return null
  }
  if(!c.canBoard&&!(c.waiting&&Number.isFinite(c.waitUntil)))return null
  const title='Board '+sailingTime(c.scheduledDeparture??c.departure)+' to '+to
  const time=c.waiting?c.waitUntil:c.departure-second>30?c.departure-8:null
  return {...call,kind:'board',time,title,
    description:time==null?title:'Skip the wait and board the '+sailingTime(c.scheduledDeparture??c.departure)+' ferry to '+to}
}

export class FerryRide{
  constructor(region,available,refresh,mode,reduced){
    this.region=region
    this.sim=region.marina.ferries
    this.available=available
    this.refresh=refresh
    this.reduced=mode!=='on'&&reduced
    this.still=mode==='still'
    this.clock=new ServiceClock(region.view.weather,'on')
    this.reset()
  }
  reset(){
    this.sim.detach()
    this.pending=this.aboard=this.action=this.label=this.info=null
  }
  press(){
    if(!this.action||!this.available()||this.pending)return false
    this.pending=this.action
    this.refresh(false)
    return true
  }
  update(p,yaw,away){
    const {clock,sim}=this
    const [x,z]=toRegion(p.x,p.z)
    // A ferry is free to pass underneath a pedestrian on a high bridge.
    if(!this.aboard&&p.y+home.alt-1.67>6)away=true
    if(away&&(this.pending||this.action||this.aboard))this.reset()
    const request=this.pending
    this.pending=null
    const skip=Number.isFinite(request?.time)
    if(skip)serviceTime(this.region.view.climate,clock.day+request.time*1000)
    // Respect reduced motion on the shore. An explicit trip starts a
    // running service clock even if incidental animation is paused.
    clock.mode=this.still||this.reduced&&!this.aboard?'still':'on'
    clock.update()
    // Motion behind a stationary camera must not keep resetting
    // temporal sampling. It belongs in the regular vehicle pass.
    const changed=sim.tick(clock.day,clock.seconds,x,z)
    this.region.view.ferryActive=changed&&clock.mode==='on'
    this.changed=!!request||changed&&!this.region.view.ferryActive
    if(away)return null
    // Carry must run once before applying the next walking step. This
    // keeps the same local point underfoot around turns and on time skips.
    const moved=sim.carry(x,z)
    let transfer,heading
    if(request&&request.kind!=='skip'){
      const X=moved?.x??x,Z=moved?.z??z
      const next=sim.context(X,Z)
      if(request.kind==='leave'?next?.canLeave:next?.canBoard&&next.route===request.line){
        transfer=sim.toggle(X,Z)
        // On boarding, look past the stern rail towards the water.
        // Ashore, follow the wharf ramp instead of its far railing.
        if(transfer)heading=transfer.aboard?-transfer.r-2.71:next.gate?.exitYaw??-transfer.r
      }
    }
    const q=transfer||moved
    const c=sim.context(q?.x??x,q?.z??z)
    this.aboard=!!c?.aboard
    this.label=this.aboard?'Ferry · '+portName(c.from)+' → '+portName(c.skipTo??c.to):c?.gate?.stop?.name
    this.info=!this.aboard?null:c.berthed&&clock.seconds<c.departure?
      'Departs '+sailingTime(c.scheduledDeparture??c.departure):
      (c.berthed&&c.canLeave?'Arrived ':'Arrives ')+sailingTime(c.skipScheduledArrival??c.skipArrival??c.scheduledArrival??c.arrival)
    this.action=ferryAction(c,clock.seconds)
    if(!q){
      if(skip)this.refresh(true)
      return null
    }
    const [u,v,a]=toVilla(q.x,q.z,heading)
    return {x:u,z:v,y:q.y-home.alt+1.67,yaw:transfer?a:yaw+q.yaw,
      transfer:!!transfer,pitch:transfer?.aboard?-.04:.012,skip,u:q.x,v:q.z}
  }
}
