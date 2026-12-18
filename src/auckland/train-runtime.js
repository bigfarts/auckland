import {SPAN,keyOf,toRegion,home} from './archive.js'
import {cityDate} from './celestial.js'
import {tracks} from './streetscape-tracks-data.js'
import {Timetable} from './train-schedule.js'
import {Fleet,viewRange} from './train-fleet.js'

function railSheet(x,z,r){
  for(let i=Math.floor((x-r)/SPAN);i<=Math.floor((x+r)/SPAN);i++)
    for(let j=Math.floor((z-r)/SPAN);j<=Math.floor((z+r)/SPAN);j++)
      if(tracks[keyOf(i,j)])return true
  return false
}

function inMotion(state){
  const {trip,next,stop,seconds,held}=state
  if(!stop||state.shunt?.motion||state.held&&state.doors>0&&state.doors<1)return true
  if(!held&&seconds-trip.arrive[next]<4.12)return true
  return next+1<trip.times.length&&trip.times[next]-seconds<10.7
}

// A paused sun is a lighting choice. Trains still progress in real
// seconds. When time is running or is scrubbed, use the city's clock.
class ServiceClock{
  constructor(weather,mode){
    this.weather=weather
    this.mode=mode
    this.time=NaN
  }
  update(film=false){
    const u=this.weather,epoch=u.epochMs.value,rev=u.clockRevision.value
    const moving=this.mode==='on'
    const now=performance.now()
    if(!Number.isFinite(this.time)||rev!==this.revision||moving&&u.timeRate.value&&!film){
      this.revision=rev
      this.time=epoch
    }else if(moving&&!film){
      this.time+=Math.max(0,now-this.last)
    }
    this.last=now
    if(!Number.isFinite(this.zoneAt)||Math.abs(this.time-this.zoneAt)>=60000||this.time<this.zoneAt){
      this.zoneAt=this.time
      this.offset=cityDate(this.time).offset*3600000
    }
    const wall=this.time+this.offset
    this.day=Math.floor(wall/86400000)*86400000
    this.seconds=(wall-this.day)*.001
  }
}
export class Trains{
  constructor(stream,options){
    this.stream=stream
    this.view=stream.view
    const mode=options.get('trains')
    this.reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
    const configured=['0','still','on'].includes(mode)
    this.rideOnly=!configured&&this.reduceMotion
    this.mode=configured?mode:this.reduceMotion?'still':'on'
    this.radius=viewRange(stream.quality)
    this.clock=new ServiceClock(this.view.weather,this.mode)
    this.clock.update()
    this.active=this.cast=false
    this.visible=[]
  }
  get aboard(){return this.passenger}
  set aboard(value){
    if(!!this.passenger!==!!value)this.view.resetEnvironment?.()
    this.passenger=value
    if(this.fleet)for(const m of [this.fleet.body,this.fleet.glass])m.userData.cabinView.value=+!!value
    // Boarding explicitly requests a moving ride, even when incidental
    // animation is disabled. An explicit still frame always stays still.
    if(this.rideOnly){
      this.mode=this.clock.mode=value?'on':'still'
      this.clock.last=performance.now()
    }
  }
  prime(x,z){
    if(this.mode==='0'||this.table||this.loading||performance.now()<this.retryAt)return
    if(railSheet(x,z,this.radius+264))this.load()
  }
  load(){
    if(!this.loading){
      this.loading=this.stream.archive.index('rail').then(data=>{
        this.table=new Timetable(data)
        this.fresh=true
        this.clock.update()
        this.table.set(this.clock.day,this.clock.seconds)
        this.stream.stationBoards.tick=null
        this.view.trafficActive=true
        this.view.invalidate()
        return this.table
      }).catch(error=>{
        this.error=String(error)
        this.retryAt=performance.now()+30000
        this.loading=null
        console.warn('Auckland rail schedule unavailable',error)
        return null
      })
    }
    return this.loading
  }
  departures(name,platform=null,count=3,arrivals=false){
    return this.table?.departures(name,platform,count,arrivals)||[]
  }
  approach(x,z,seconds=33){
    const next=this.table?.approach(x,z,seconds)??null
    // A warning starts while a train at line speed can still be beyond
    // the low-detail draw radius. Keep alternating the two red lights.
    if(next&&this.mode==='on'&&!this.film)this.active=true
    return next
  }
  blocked(...args){return this.fleet?.blocked(...args)??false}
  // Update the train and passenger on the same clock sample. With
  // separate frame times a standing rider would slide inside a moving
  // car by a whole seat pitch on a slow frame.
  passengerSample(id){
    const clock=this.clock
    if(this.mode==='still'&&clock.revision===clock.weather.clockRevision.value)
      return this.table.visible.find(t=>t.id===id)
    this.clock.update()
    const active=this.table.set(this.clock.day,this.clock.seconds)
    this.prepared=active
    return active.find(t=>t.id===id)
  }
  frame(dt,film){
    const {stream,view,clock}=this
    this.active=false
    this.film=film
    if(this.mode==='0')return
    const p=view.camera.position
    const [x,z]=toRegion(p.x,p.z)
    if(!this.table){
      this.prime(x,z)
      return
    }
    const table=this.table,prepared=this.prepared
    this.prepared=null
    const previous=this.fresh||prepared?NaN:clock.time
    let changed=this.fresh||clock.revision!==clock.weather.clockRevision.value
    this.fresh=false
    if(!prepared)clock.update(film)
    const local=table.nearby(x,z,this.radius+106)
    if(!local&&!this.visible.length&&!stream.stationBoards.active.size)return
    const active=prepared||table.set(clock.day,clock.seconds)
    stream.stationBoards.update(x,z,clock.seconds)
    if(!this.fleet&&active.some(q=>(q.x-x)**2+(q.z-z)**2<(q.route.half+this.radius)**2)){
      this.fleet=new Fleet(stream,table)
    }
    if(this.fleet){
      const y=p.y+home.alt
      const moved=Math.abs(x-this.x)+Math.abs(z-this.z)+Math.abs(y-this.y)
      if(clock.time!==previous||!(moved<.2)){
        if(this.fleet.scan(active,x,y,z)||changed||!(moved<.2)||stream.traffic.dirty){
          this.x=x;this.y=y;this.z=z
          const wasCasting=this.cast
          view.info.rail=this.fleet.frame(x,y,z)
          this.visible=this.fleet.nearby
          this.cast=this.fleet.cast
          if(wasCasting||this.cast)stream.traffic.dirty=true
          changed=true
        }
      }
    }
    this.active=(changed||this.mode==='on'&&this.visible.some(inMotion))&&!film
    // On a quiet branch allow a stationary camera to settle completely.
    // A sparse wake-up brings an approaching service into view.
    if(!this.active&&local&&this.mode==='on'&&!film&&!this.wake){
      this.wake=setTimeout(()=>{
        this.wake=null
        view.trafficActive=true
      },1650)
    }
  }
}
