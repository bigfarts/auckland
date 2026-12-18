import {canopyDay} from './canopy-calendar.js'
import * as T from '../../vendor/three/three.module.js'
import {toRegion} from './archive.js'
import {cityDate,cityInstant,formatTime,observer,ephemeris,horizontal,sunlightHours} from './celestial.js'
import {fogDepth} from './sky-weather-fog.js'
import {fetchWeather} from './forecast.js'

const bound=T.MathUtils.clamp,step=T.MathUtils.smoothstep,mix=T.MathUtils.lerp
const preset=(title,cloud,base,wind,direction,rain,wet,visibility)=>
  Object.freeze({title,cloud,base,wind,direction,rain,wet,visibility,
    cloudLow:0,cloudMid:0,cloudHigh:0,layerWeight:0})
export const climatePresets=Object.freeze({
  original:preset('Summer light',.44,1740,3.8,236,0,0,80000),
  clear:preset('Clear',0,2160,2.3,112,0,0,80000),
  broken:preset('Clouds',.426,1400,5.5,238,0,0,55000),
  overcast:preset('Overcast',.933,720,6.1,243,0,.074,23600),
  mist:preset('Fog',.76,185,1.3,54,0,.313,745),
  rain:preset('Rain',.986,495,6.4,32,.488,.881,5290),
  squall:preset('Squall',1,344,12.86,262,.933,1,2320)
})
const standardDate='2027-02-15',standardMinutes=808
const defaultEpoch=cityInstant(standardDate,standardMinutes)
const controls={cloud:'cloud',rain:'rain',wind:'wind',bearing:'direction',fog:'visibility',cloudBase:'base',wet:'wet'}
const keys=['weather','hour','date','rate','utcOffset','layers',...Object.keys(controls)]
const validLayers=a=>Array.isArray(a)&&a.length===3&&[0,1,2].every(i=>Number.isFinite(a[i])&&a[i]>=0&&a[i]<=1)
const validDate=date=>typeof date==='string'&&date>='1970-01-01'&&date<='2100-12-31'&&
  /^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(cityInstant(date,720))
const vectors=Object.keys(climatePresets.broken).filter(k=>k!=='title')
const ease=(a,b,dt,k)=>mix(a,b,1-Math.exp(-dt*k))
const turn=(a,b)=>((b-a+540)%360)-180
const twilightTint=new T.Vector3(.825,.736,.784)
const darkTint=new T.Vector3(.021,.033,.066)

export function climateQuery(params){
  const options={}
  const name=params.get('weather')
  if(name&&Object.hasOwn(climatePresets,name))options.weather=name
  const date=params.get('date')
  if(validDate(date))options.date=date
  if(options.date&&params.get('utcOffset')==='12')options.utcOffset=12
  const layers=params.get('layers')?.split(',').map(x=>x.trim()?Number(x):NaN)
  if(validLayers(layers))options.layers=layers
  const hour=params.get('hour')?.trim()
  if(hour&&/^([0-9]|[01]\d|2[0-3]):[0-5]\d$/.test(hour)){
    const [h,m]=hour.split(':').map(Number)
    options.hours=h+m/60
  }else if(hour&&Number.isFinite(+hour)&&+hour>=0&&+hour<24)options.hours=+hour
  for(const key of ['rate',...Object.keys(controls)]){
    const value=params.get(key)?.trim()
    if(value&&Number.isFinite(+value))options[key]=+value
  }
  return options
}
export class Climate {
  constructor(view,params){
    this.view=view
    this.u=view.weather
    this.name='original'
    this.samples={...climatePresets.original}
    this.target={...this.samples}
    this.changed=true
    this.pending=false
    this.liveStatus='off'
    this.report=null
    this.syncClock=false
    this.time=defaultEpoch
    this.rate=0
    this.site=observer(0,0)
    this.set(climateQuery(params),true)
  }
  get active(){return this.name!=='original'}
  get date(){return this.local.date}
  get minutes(){return this.local.minutes}
  updateSite(){
    const p=this.view.camera.position
    const [x,z]=toRegion(p.x,p.z)
    if(Math.hypot(x-this.site.x,z-this.site.z)<148)return false
    this.site=observer(x,z)
    this.localDay=null
    return true
  }
  set(input={},initial=false){
    const {u}=this
    const original=input.weather==='original'
    if(original)input={weather:'original'}
    const date=validDate(input.date)?input.date:null
    const reset=original||initial
    if(reset){
      this.rate=0
      this.time=defaultEpoch
      this.syncClock=false
      u.windOffset.value.set(0,0)
      u.weatherTime.value=0
    }
    const timeChange=Number.isFinite(input.hours)||date||Number.isFinite(input.rate)||input.now
    const layered=validLayers(input.layers)
    const manual=layered||Object.keys(controls).some(k=>Number.isFinite(input[k]))
    if(original||manual||input.weather)this.disconnect()
    if(input.now){
      this.time=Date.now()
      this.rate=1
      this.syncClock=true
    }else if(timeChange){
      this.syncClock=false
      const local=cityDate(this.time)
      if(date||Number.isFinite(input.hours)){
        const minutes=Number.isFinite(input.hours)?bound(input.hours*60,0,1439.999):local.minutes
        const next=cityInstant(date||local.date,minutes,input.utcOffset===12?12:local.offset)
        if(Number.isFinite(next))this.time=next
        this.rate=0
      }
      if(Number.isFinite(input.rate))this.rate=bound(input.rate,0,3600)
    }
    if(timeChange||reset)u.clockRevision.value++
    const choice=Object.hasOwn(climatePresets,input.weather)?input.weather:
      !this.active&&(manual||timeChange)?'broken':null
    if(choice){
      this.name=choice
      this.target={...climatePresets[choice]}
    }
    const t=this.target
    if(Number.isFinite(input.wind))t.wind=bound(input.wind,0,45)
    if(Number.isFinite(input.bearing))t.direction=((input.bearing%360)+360)%360
    if(layered){
      const [cloudLow,cloudMid,cloudHigh]=input.layers
      Object.assign(t,{cloudLow,cloudMid,cloudHigh,layerWeight:1})
      t.cloud=1-(1-cloudLow)*(1-cloudMid)*(1-cloudHigh)
    }else if(Number.isFinite(input.cloud)){
      // The one coverage slider takes over from the report. Editing
      // wind, time or wetness leaves the measured strata in place.
      Object.assign(t,{cloudLow:0,cloudMid:0,cloudHigh:0,layerWeight:0})
    }
    if(Number.isFinite(input.cloud))t.cloud=bound(input.cloud,0,1)
    if(Number.isFinite(input.fog))t.visibility=bound(input.fog,120,80000)
    if(Number.isFinite(input.rain)){
      t.rain=bound(input.rain,0,1)
      t.wet=bound(.73*Math.sqrt(t.rain)+t.rain*.55,0,1)
    }
    if(Number.isFinite(input.wet))t.wet=bound(input.wet,0,1)
    if(Number.isFinite(input.cloudBase))t.base=bound(input.cloudBase,100,6000)
    if(choice||manual){
      if(!this.active||initial||input.immediate||!u.weatherMode.value){
        this.samples={...t}
        this.pending=false
      }else this.pending=true
    }
    this.updateSite()
    this.changed=true
    this.refresh()
    this.view.invalidate()
    this.view.weatherDirty=true
    return this
  }
  updateSky(){
    const {u,site}=this
    const data=this.data=ephemeris(this.time,site)
    u.sunVector.value.fromArray(data.sun.vector)
    u.solarScale.value=this.active?1/data.sun.distanceAU:1
    u.fogHeight.value=this.active?fogDepth(data.sun,this.samples):27.7
    u.moonVector.value.fromArray(data.moon.vector)
    const a=data.sun.apparent
    const night=this.active?1-step(a,-7.2,3.2):0
    const day=step(a,-6.4,14)
    const dark=1-step(a,-10.4,2.5)
    const phase=data.moon.lit*step(data.moon.apparent,0,31)
    const s=this.samples
    const overcast=step(u.cloudCover.value,.524,1)
    const light=u.sceneGrade.value.set(1,1,1)
    u.nightLevel.value=night
    u.twilightResponse.value=this.active?step(a,-3.85,.16)*(1-step(a,4.37,16.47))*(1-overcast*.854):0
    if(!this.active){
      u.hazeTint.value.set(.56,.699,.963)
      return
    }
    // Spectral adaptation is gradual across civil and nautical twilight.
    // Keep skylight legible after sunset; direct light is handled by
    // the moving directional emitter with its own physical horizon.
    light.lerp(twilightTint,1-day)
    const bloom=step(a,-6.2,-.8)*(1-step(a,1.8,16))*(1-overcast*.88)
    light.x+=.228*bloom;light.y-=.051*bloom;light.z-=.146*bloom
    const damp=1-.23*overcast-.198*s.rain
    light.multiplyScalar(damp)
    const moon=1+phase*.53*(1-overcast*.884)
    light.lerp(darkTint,(1-(1-dark)**1.7))
    light.multiplyScalar(1+(moon-1)*dark)
    u.hazeTint.value.set(
      mix(.047,.594+.41*bloom,.05+day*.95),
      mix(.074,.704+.17*bloom,.05+day*.95),
      mix(.135,.958-.25*bloom,.05+day*.95)
    ).multiplyScalar((1-dark*.842)*damp)
  }
  refresh(){
    const {u}=this
    const v=this.samples
    this.local=cityDate(this.time)
    if(this.local.date!==this.localDay){
      this.solar=sunlightHours(this.local.date,this.site)
      this.localDay=this.local.date
      if(u.canopyDay)u.canopyDay.value=canopyDay(this.localDay)
    }
    u.weatherMode.value=+this.active
    u.epochMs.value=this.time
    u.localHours.value=this.local.hours
    u.timeRate.value=this.rate
    // A sky of thin high cirrus can cover the entire dome without
    // cutting out direct light as an opaque maritime deck would.
    const opacity=1-(1-v.cloudLow)*(1-.808*v.cloudMid)*(1-.49*v.cloudHigh)
    const effective=Math.max(.86*v.rain,Math.min(v.cloud,opacity))
    u.cloudCover.value=mix(v.cloud,effective,v.layerWeight)
    u.cloudLayers.value.set(v.cloudLow,v.cloudMid,v.cloudHigh,v.layerWeight)
    u.rainLevel.value=v.rain
    u.wetness.value=v.wet
    u.cloudBase.value=v.base
    u.mistDensity.value=this.active?Math.max(0,3.912/v.visibility-.000047):0
    const a=Math.PI*v.direction/180
    const [wx,wz]=horizontal(this.site,-Math.sin(a)*v.wind,-Math.cos(a)*v.wind)
    u.windVector.value.set(this.active?wx:0,this.active?wz:0)
    this.updateSky()
  }
  transition(dt){
    const v=this.samples,t=this.target
    let error=0
    for(const k of vectors){
      const distance=k==='direction'?turn(v.direction,t.direction):t[k]-v[k]
      const speed=k==='wet'?(distance<0?.067:.52):1.614
      if(Math.abs(distance)<=.0002*Math.max(1,t[k]))v[k]=t[k]
      else{
        if(k==='visibility')v[k]=1/ease(1/v[k],1/t[k],dt,speed)
        else v[k]=ease(v[k],v[k]+distance,dt,speed)
        error+=Math.abs(distance)
      }
    }
    this.pending=error>.0002
  }
  advance(dt){
    const {u}=this
    const refresh=this.changed||this.pending
    this.changed=false
    if(this.active){
      const moved=this.updateSite()
      if(this.syncClock)this.time=Date.now()
      else if(this.rate)this.time+=this.rate*dt*1000
      if(this.pending)this.transition(dt)
      if(this.rate||refresh||moved)this.refresh()
      const motion=dt*Math.max(1,Math.pow(this.rate,.221))
      u.weatherTime.value+=dt
      u.windOffset.value.addScaledVector(u.windVector.value,motion)
      if(this.liveStatus!=='off'&&Date.now()>this.nextCheck&&!this.request)this.updateForecast()
    }
    return refresh
  }
  disconnect(){
    // A stopped report retains its modelled conditions as editable values.
    if(this.name==='live')this.name='broken'
    this.request?.abort()
    this.request=null
    this.liveStatus='off'
    this.report=null
  }
  async live(){
    this.disconnect()
    this.set({now:true})
    return this.updateForecast()
  }
  async updateForecast(){
    const request=this.request=new AbortController()
    this.liveStatus='updating'
    const timer=setTimeout(()=>request.abort(),11000)
    try{
      const report=await fetchWeather(request.signal)
      if(this.request!==request)return false
      this.name='live'
      this.target=report
      this.report=report
      this.pending=true
      this.liveStatus='online'
      this.nextCheck=Date.now()+900000
      this.changed=true
      return true
    }catch{
      if(this.request===request){
        this.liveStatus='unavailable'
        this.nextCheck=Date.now()+300000
        this.changed=true
      }
      return false
    }finally{
      clearTimeout(timer)
      if(this.request===request)this.request=null
    }
  }
  url(url){
    // A share is a snapshot. It cannot trigger a weather network request.
    const q=url.searchParams
    for(const id of keys)q.delete(id)
    if(!this.active)return url
    const preset=this.name==='live'?'broken':this.name
    q.set('weather',preset)
    q.set('date',this.date)
    q.set('hour',formatTime(this.minutes))
    // The second occurrence of a time during the April change needs
    // an offset. Unambiguous links stay short.
    if(this.local.offset===12&&this.minutes>=120&&this.minutes<180&&
      cityInstant(this.date,this.minutes,13)!==cityInstant(this.date,this.minutes,12))q.set('utcOffset',12)
    if(this.rate)q.set('rate',this.rate)
    const t=this.target
    const original=climatePresets[preset]
    if(t.layerWeight){
      q.set('layers',[t.cloudLow,t.cloudMid,t.cloudHigh].map(x=>+x.toFixed(5)).join(','))
      q.set('cloud',+t.cloud.toFixed(5))
    }
    for(const [id,field] of Object.entries(controls)){
      // A manually adjusted rain level infers surface water. A live
      // report or a drying street can have independent surface moisture.
      if(t[field]!==original[field]||(id==='wet'&&t.rain!==original.rain))
        q.set(id,+t[field].toFixed(5))
    }
    return url
  }
}
