import * as T from '../../vendor/three/three.module.js'
import {home,toRegion,toVilla} from './archive.js'
import {doors,landing,lastCall,matches,platformFace} from './train-platform.js'
import {carPose} from './train-position.js'
import {saloonFloor} from './train-layout.js'
import {lineColours} from './station-signs.js'

const clamp=T.MathUtils.clamp
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const label=line=>line==='HUIA'?'Te Huia':line
const pose=new T.Matrix4()
function control(touch,activate){
  const button=document.createElement('button')
  button.id='ride'
  button.type='button'
  button.className='pill'
  const line=document.createElement('span')
  line.style.cssText='padding:4px 8px;border-radius:18px;white-space:nowrap;font-weight:700;font-size:12px'
  const text=document.createElement('span')
  text.style.cssText='font-variant-numeric:tabular-nums;overflow-wrap:anywhere;text-wrap:balance'
  button.append(line,text)
  if(!touch){
    const key=document.createElement('kbd')
    key.style.cssText='display:inline-block;position:static;flex:none;line-height:18px;width:21px;text-align:center;font-size:11px;'+
      'color:#e4f2df;border:1px solid #ffffff50;border-radius:5px;background:#ffffff13'
    key.textContent='B'
    button.append(key)
    button.setAttribute('aria-keyshortcuts','B')
  }
  button.hidden=true
  button.onclick=activate
  document.getElementById('navigation').append(button)
  return action=>{
    button.hidden=!action
    if(!action)return
    const [bg,fg]=lineColours[action.line]||['#375171','#fff']
    line.style.backgroundColor=bg
    line.style.color=fg
    line.textContent=label(action.line)
    text.textContent=action.title
    button.title=action.description||action.title
    button.setAttribute('aria-label',line.textContent+' · '+button.title)
  }
}

function platformAction(trains,x,y,z){
  const face=platformFace(x,y,z)
  if(!face)return null
  const table=trains.table
  for(const service of trains.visible){
    const {stop,route,side,next}=service
    if(!stop||!side||service.awaiting||next>=lastCall(route)||!matches(table,face,stop))continue
    if(service.doors<.64){
      // At a still frame the doors cannot open without advancing time.
      if(trains.mode==='still')continue
      return null
    }
    const cars=trains.fleet.cars.get(route)
    let nearest=null,best=Infinity
    for(const {offset,car} of doors(cars)){
      const p=route.point(service.s+offset)
      const d=Math.hypot(p.x-x,p.z-z)
      if(d<best){
        best=d
        nearest={offset,car}
      }
    }
    if(nearest)return {kind:'board',service,nearest,line:route.line,title:'Board · '+route.destination,
      description:'Board the train to '+route.destination+' on platform '+face.number}
  }
  // The time jump is deliberate and labelled. The same local clock
  // powers the sky, the station boards and the doors.
  const calls=trains.departures(face.name,face.number,5)
  for(const dep of calls){
    const trip=table.services[dep.id]
    if(dep.call>=lastCall(trip.route)||dep.departure<8)continue
    const wait=dep.departure-Math.min(12,(dep.departure-dep.eta)*.5)
    if(wait<=.125)continue
    return {kind:'wait',line:dep.line,time:table.stamp+Math.round((table.now+wait)*1000),
      title:'Jump to '+dep.scheduled+' · '+dep.destination,
      description:'Set Auckland time just before the '+dep.scheduled+' train to '+dep.destination}
  }
  return null
}
const carAt=(cars,u)=>cars.find(car=>Math.abs(car.offset-u)<=car.size*.5+.00001)
function bounds(car,z){
  const am=car.type==='cab'||car.type==='trailer'
  const door=Math.min(...car.doors.map(d=>Math.abs(d-z)))
  let width=door<.593?1.02:door<.871?.548:door<1.135?.391:.217
  if(car.type==='trailer'&&Math.abs(z)<3.501)width=.503
  if(car.type==='cafe'&&Math.abs(z)<4.72)width=.274
  if(car.size*.5-Math.abs(z)<.472)width=.385
  return {width,floor:am?saloonFloor(car.type==='trailer',z):1.068}
}

function riderPosition(world,service,car,chain,lateral,eye){
  carPose(world,service,car,pose)
  const m=pose.elements
  const x=lateral*car.sign,z=(chain-car.offset)*car.sign
  return {
    x:m[12]+m[0]*x+m[4]*eye+m[8]*z,
    y:m[13]+m[1]*x+m[5]*eye+m[9]*z,
    z:m[14]+m[2]*x+m[6]*eye+m[10]*z,
    angle:Math.atan2(m[8]*car.sign,m[10]*car.sign)-home.angle
  }
}

export class TrainRide{
  constructor(region,canvas,touch,available,refresh){
    this.region=region
    this.trains=region.trains
    this.available=available
    this.refresh=refresh
    this.show=control(touch,()=>{
      if(this.press())canvas.focus({preventScroll:true})
    })
    this.checkAt=0
  }
  reset(){
    this.rider=null
    this.action=null
    this.show(null)
    this.checkAt=0
    this.trains.aboard=null
  }
  present(action){
    const prev=this.action
    this.action=action
    if(prev?.title!==action?.title||prev?.line!==action?.line||prev?.description!==action?.description)this.show(action)
  }
  press(){
    const action=this.action
    if(!action||!this.available())return false
    const rider=this.rider
    if(action.kind==='wait'){
      const day=Math.floor(action.time/86400000)*86400000
      const date=new Date(day).toISOString().slice(0,10)
      this.region.view.climate.set({date,hours:(action.time-day)/3600000,rate:0})
      this.present(null)
      this.checkAt=performance.now()+96
      this.refresh(true)
      return true
    }
    if(action.kind==='board'){
      const {service,nearest}=action
      if(!service.stop||service.doors<.61)return false
      const cars=this.trains.fleet.cars.get(service.route)
      const group=cars.filter(car=>car.type!=='diesel'&&car.unit===nearest.car.unit)
      const limit=car=>car.type==='cab'?9.284:car.size*.5-(car.type==='driving'?2.383:car.type==='cafe'?1.142:.694)
      const {stamp,now}=this.trains.table
      this.rider=this.trains.aboard={
        trip:service.trip,cars:group,chain:nearest.offset,lateral:service.side*.126,
        min:group.at(-1).offset-limit(group.at(-1)),max:group[0].offset+limit(group[0]),
        origin:service.next,startStamp:stamp+Math.round((now-service.seconds)/86400)*86400000,
        fallback:action.fallback,first:true,exit:null
      }
    }else if(rider){
      rider.exit=action.kind==='cancel'?null:action.index
    }else return false
    this.present(null)
    this.refresh(false)
    return true
  }
  leave(rider,index){
    const trip=rider.trip
    const call=trip.move(trip.arrive[index]+5.7)
    const group=doors(rider.cars).sort((a,b)=>Math.abs(a.offset-rider.chain)-Math.abs(b.offset-rider.chain))
    let landingPoint=null
    for(const door of group){
      landingPoint=landing(this.trains.table,call,door.offset)
      if(landingPoint)break
    }
    this.reset()
    if(!landingPoint)return rider.fallback
    const q=landingPoint
    const angle=Math.atan2(-q.tx,-q.tz)-.37*call.side
    const [x,z,yaw]=toVilla(q.x,q.z,angle)
    return {x,z,y:q.y-home.alt+1.67,yaw,pitch:-.049,speed:0}
  }
  update(position,yaw,dx,dz,dt,air,rate){
    const trains=this.trains
    if(air||!trains.table||trains.mode==='0'){
      if(this.action||this.rider)this.reset()
      return null
    }
    const rider=this.rider
    if(!rider){
      const now=performance.now()
      if(this.checkAt>now)return null
      this.checkAt=now+106
      const [x,z]=toRegion(position.x,position.z)
      const action=platformAction(trains,x,position.y+home.alt-1.67,z)
      if(action?.kind==='board')action.fallback={x:position.x,y:position.y,z:position.z,yaw,speed:0}
      this.present(action)
      return null
    }
    const {trip}=rider
    const service=trains.passengerSample(trip.id)
    const last=lastCall(trip.route)
    // A clock jump can skip entire calls or even reach the next day's
    // service with the same trip number. Anchor the ride to its own day.
    const elapsed=(trains.table.stamp-rider.startStamp)*.001+trains.table.now
    if(!service||Math.abs(elapsed-service.seconds)>1){
      return this.leave(rider,elapsed>=trip.end?rider.exit??last:rider.origin)
    }
    if(service.next<rider.origin)return this.leave(rider,rider.origin)
    const {route,next,stop,side,doors:opening,speed}=service
    if(next>last)return this.leave(rider,last)
    if(rider.exit!=null&&(next>rider.exit||next===rider.exit&&stop&&opening>.63))return this.leave(rider,rider.exit)
    if(next===last&&stop&&opening>.76)return this.leave(rider,last)
    rider.label=stop?trains.table.labels[stop][0]+' Station':'To '+route.destination
    const current=stop&&opening>.63
    const exit=current?next:Math.min(last,next+(stop?1:0))
    const destination=trains.table.labels[route.calls[exit]][0]
    const cancel=rider.exit!=null
    this.present({kind:current?'exit':cancel?'cancel':'next',line:route.line,index:exit,
      title:(current?'Get off · ':cancel?'Stay aboard · ':'Get off at ')+destination,
      description:current?'Step onto the platform at '+destination:
        cancel?'Cancel the requested stop at '+destination:'Get off automatically at '+destination})
    const {cars}=rider
    const stride=dt*Math.min(rate,3.68)/Math.max(1,Math.hypot(dx,dz))
    const along=rider.chain<(rider.max+rider.min)*.5?Math.PI:0
    const facing=rider.first?along+side*.137:yaw-rider.angle
    const cs=Math.cos(facing),sn=Math.sin(facing)
    rider.chain=clamp(rider.chain+stride*(dz*cs-dx*sn),rider.min,rider.max)
    const car=carAt(cars,rider.chain),local=(rider.chain-car.offset)*car.sign
    const {width,floor}=bounds(car,local)
    rider.lateral=clamp(rider.lateral+stride*(dx*cs+dz*sn),-width,width)
    const moving=trains.reduceMotion?0:Math.min(1,speed/12)
    const sway=.009*moving*Math.sin(service.s*.211)
    const target=floor+1.593+.005*moving*Math.sin(service.s*.934)
    rider.eye=rider.first?target:T.MathUtils.lerp(rider.eye,target,1-Math.exp(-dt*17))
    const eye=riderPosition(this.region.world,service,car,rider.chain,rider.lateral+sway,rider.eye)
    // Blend the two body frames at a flexible gangway. On a curve the
    // articulated ends rotate about their separate bogie pivots.
    const gap=car.size*.5-Math.abs(local)
    if(gap<.355){
      const other=carAt(cars,rider.chain+Math.sign(local)*car.sign*.357)
      if(other){
        const q=riderPosition(this.region.world,service,other,rider.chain,rider.lateral+sway,rider.eye)
        const w=.5*(1-gap/.355)
        for(const k of ['x','y','z'])eye[k]+=(q[k]-eye[k])*w
        eye.angle+=wrap(q.angle-eye.angle)*w
      }
    }
    const [x,z]=toVilla(eye.x,eye.z)
    const aim=rider.first?eye.angle+facing:yaw+wrap(eye.angle-rider.angle)
    const pitch=rider.first?-.123:undefined
    rider.first=false
    rider.angle=eye.angle
    return {x,z,y:eye.y-home.alt,yaw:aim,pitch,speed}
  }
}
