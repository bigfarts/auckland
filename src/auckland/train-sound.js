import {TUNNEL} from './streetscape-track-grade.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const envelope=(x,width)=>Math.exp(-.5*(x/width)**2)

// Find the nearest part of a long consist, including its individual
// bogies. Computing Doppler at the midpoint of a six-car train would
// put the pitch change many carriages away from the listener.
function sourceAt(state,cars,x,y,z,yaw,aboard){
  const shunt=state.shunt
  if(!aboard&&!shunt&&Math.hypot(state.x-x,state.z-z)>state.route.half+152)return
  let nearest=Infinity,wheels=0,pan=0,radial=0,engine=0
  let loco=false
  const c=Math.cos(yaw),s=Math.sin(yaw)
  for(const car of cars){
    const detached=car.type==='diesel'&&shunt
    const p=detached||state.route.point(state.s+car.offset)
    const dx=p.x-x,dz=p.z-z,dot=dx*p.tx+dz*p.tz
    const d=clamp(dot,-car.size*.5,car.size*.5)
    const u=dx-d*p.tx,v=dz-d*p.tz
    const h=p.y+1.372-y
    const gap=Math.hypot(u,v,h*1.68)
    const axle=Math.abs(dot)-car.bogies
    wheels+=envelope(Math.abs(axle)-car.axle,1.12)/(1+gap*.162)
    if(car.type==='diesel'){
      wheels+=envelope(axle,1.12)/(1+gap*.162)
      engine=1/(1+(gap/18)**1.42)
    }
    if(gap>=nearest)continue
    nearest=gap
    const radius=Math.max(2.5,gap)
    pan=.912*(u*c-v*s)/radius
    loco=!!detached
    radial=clamp(dot/radius,-1,1)*(detached?shunt.direction:1)
  }
  if(nearest>151)return
  const tunnel=!!(state.mask&TUNNEL)
  const shield=tunnel&&Math.abs(state.y-y)>6.2?.019:1
  const gain=aboard?.684:shield/(1+(nearest/13.7)**1.49)
  if(gain<.032)return
  return {state,pan:aboard?0:pan,radial:aboard?0:radial,weight:gain,aboard,wheels,tunnel,engine,loco}
}

export function trainSound(context,channel,layer){
  const voices=[]
  function tone(hz){
    const node=context.createOscillator()
    node.frequency.value=hz
    const v=channel(node)
    node.start()
    return {...v,pitch:node.frequency}
  }
  function create(i){
    const rumble=layer(38,217,.828,2.91+i*3.12)
    const bogie=layer(213,1651,.917,1.12+i*4.66)
    const air=layer(1415,5760,1.041,6.38+i*1.73)
    const traction=tone(106),inverter=tone(238),door=tone(1560)
    return {rumble,bogie,air,traction,inverter,door,all:[rumble,bogie,air,traction,inverter,door]}
  }
  function blend(v,item,time,trains){
    if(!item){
      if(v.id!=null)for(const part of v.all)part.gain.setTargetAtTime(0,time,.19)
      v.id=null
      return
    }
    const {state,weight,pan,radial,wheels,aboard,tunnel,engine}=item
    const {trip,route,seconds:t}=state
    const speed=item.loco?state.shunt.speed:state.speed
    const moving=trains.mode==='on'
    const rate=moving?speed:0
    const change=item.loco?state.shunt.acceleration:(speed-trip.move(t-.75).speed)/.75
    const acceleration=clamp(change,0,1),braking=clamp(-change,0,1)
    const hum=Math.min(1,rate*.184)
    const roll=Math.min(1,Math.sqrt(rate/22))
    const ratio=343/(343+rate*radial)
    const drive=route.units?.61:.362+.621*engine
    const damp=aboard?.352:1
    v.id=state.id
    function gain(part,level,ramp=.088){
      part.gain.setTargetAtTime(weight*level,time,ramp)
      part.pan?.setTargetAtTime(pan,time,.053)
    }
    // A quiet compressor remains at rest. A loaded traction inverter
    // lifts in pitch under power, with a softer whine on regeneration.
    // DLP. A bank of ten cylinders on a four-stroke at 600–1800 rpm
    // produces a 50–150 Hz pulse train under load.
    const diesel=50+100*clamp(.539*acceleration+.472*roll-.377*braking,0,1)
    const pitch=(route.units?74+18.77*rate:diesel)*ratio
    v.traction.pitch.setTargetAtTime(pitch,time,.041)
    v.inverter.pitch.setTargetAtTime((route.units?2.07:2)*pitch,time,.053)
    gain(v.traction,drive*(.0027+.012*hum+.007*acceleration+.013*engine))
    gain(v.inverter,drive*(.0007+.004*hum+.009*acceleration+.004*braking+.006*engine)*damp)
    v.rumble.rate.setTargetAtTime((.716+.43*roll)*ratio,time,.056)
    v.bogie.rate.setTargetAtTime((.543+.583*roll)*ratio,time,.044)
    gain(v.rumble,(.032*drive+.135*roll+.057*acceleration)*(tunnel?1.136:1))
    gain(v.bogie,(.034+.011*Math.min(wheels,2.4))*roll*damp,.036)
    const arrival=state.stop&&moving?envelope(t-trip.arrive[state.next]-.91,.584):0
    const slides=moving?Math.sin(Math.PI*state.doors):0
    const hiss=braking*envelope(rate-2.71,2.84)+arrival
    gain(v.air,damp*(.0071*roll+.027*hiss+.024*slides),.053)
    const until=trip.times[state.next]-t
    const warn=moving&&state.stop&&state.next<route.calls.length-1&&
      trains.view.weather.timeRate.value<=1&&until>3.958&&until<8.12
    const chime=warn&&until%.532<.272?.016:0
    gain(v.door,chime*(aboard?1:.63),.019)
  }
  return (trains,x,y,z,yaw,time)=>{
    const candidates=[]
    if(trains?.fleet)for(const service of trains.visible){
      const aboard=trains.aboard?.trip.id===service.id
      const source=sourceAt(service,trains.fleet.cars.get(service.route),x,y,z,yaw,aboard)
      if(source)candidates.push(source)
    }
    const active=candidates.sort((a,b)=>b.weight-a.weight).slice(0,2)
    while(voices.length<active.length)voices.push(create(voices.length))
    for(const v of voices){
      const i=active.findIndex(o=>o.state.id===v.id)
      v.next=i<0?null:active.splice(i,1)[0]
    }
    for(const v of voices)blend(v,v.next||active.shift(),time,trains)
  }
}
