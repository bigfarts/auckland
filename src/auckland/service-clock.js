import {cityDate} from './celestial.js'

// A paused sun is a lighting choice. Scheduled vehicles progress in real
// seconds. When time is running or is scrubbed, use the city's clock.
export class ServiceClock{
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
// Some GTFS times fall outside the calendar date (e.g. 25:05).
// Convert on the Auckland wall clock before applying the time zone.
export function serviceTime(climate,wall){
  const day=Math.floor(wall/86400000)*86400000
  const date=new Date(day).toISOString().slice(0,10)
  climate.set({date,hours:(wall-day)/3600000,rate:0})
}
