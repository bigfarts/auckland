// A diesel needs to change ends. Use the actual turnouts either side
// of The Strand to move the locomotive around the stationary carriages.
// GTFS describes the passenger calls, not yard moves. The timing here
// is a simulation, with time for uncoupling, cab changes and brake tests.
const alignment=(path,point)=>{
  const chain=new Float64Array(path.length)
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    chain[i]=chain[i-1]+Math.hypot(b.x-a.x,b.z-a.z)
  }
  return {chain,path,point}
}
const phase=(elapsed,start,duration)=>Math.min(1,Math.max(0,(elapsed-start)/duration))
const ease=x=>x*x*(3-2*x)
const seconds=600

// Two refurbished rakes can be out together. The feed omits block IDs.
// Pair consecutive workings and allow for the off-map trip to Hamilton
// and back before reusing a number. These assignments are illustrative.
export const regionalSets=[
  {engine:9786,leading:'SRV5993',cafe:'SRC3436'},
  {engine:9757,leading:'SRV5893',cafe:'SRC5889'}
]
export function allocateRegional(rows){
  const ready=regionalSets.map(()=>-Infinity),parked=[]
  for(const row of rows){
    const {route}=row.trip
    if(route.units)continue
    const day=Math.floor(row.start/86400)
    if(!route.direction){
      const start=ready.findIndex(t=>t<=row.start)
      row.rake=start<0?ready.indexOf(Math.min(...ready)):start
      ready[row.rake]=Infinity
      parked.push({day,rake:row.rake})
    }else{
      const prior=row.previous?.rake
      const i=parked.findIndex(p=>p.day===day&&(prior==null||prior===p.rake))
      row.rake=i<0?ready.indexOf(Math.min(...ready)):parked.splice(i,1)[0].rake
      ready[row.rake]=row.end+9000
    }
  }
}

export class Strand{
  constructor(paths,coords,route,engine){
    const [main,bypass]=paths.map(ids=>alignment(ids.map(i=>coords[i]),route.point))
    const centre=main.path.indexOf(route.path[route.chain.indexOf(0)])
    if(centre<0)throw Error('The Strand platform mark is missing from the through track')
    this.main=main
    this.bypass=bypass
    this.origin=main.chain[centre]
    this.leading=this.origin-route.half+engine*.5
    this.trailing=this.origin+route.half+engine*.5
    this.engine=engine
    // The common western lead is 30 m long. Both axles and the coupler
    // clear the crossover before the driver changes direction.
    this.west=12
    this.east=main.chain.at(-1)-60
    this.extra=bypass.chain.at(-1)-main.chain.at(-1)
  }
  reserve(row){
    const boarding=row.trip.times[0]+row.offset-seconds
    if(boarding-row.start<800)return false
    row.shunt={}
    row.available=boarding
    return true
  }
  position(row,state,now){
    const t=now-row.start,open=now-row.available
    const q=row.shunt
    // Reversing the route already reverses the four-car rake. Offset it
    // by one engine length until the newly coupled DLP sets it back to
    // its booked stopping mark. Keep all doors closed during movements.
    const back=phase(t,706,37)
    state.s=this.engine*(1-ease(back))
    state.speed=this.engine*6*back*(1-back)/37
    state.doors=Math.min(state.doors,1-ease(phase(t,37,3))+ease(phase(open,0,3)))
    state.awaiting=open<0
    if(t>=744)return
    state.shunt=q
    q.route=this.main
    let from,to,start,duration
    if(t<263){
      from=this.leading;to=this.west
      start=122;duration=71
    }else if(t<471){
      q.route=this.bypass
      from=this.west;to=this.east+this.extra
      start=282;duration=158
    }else if(t<652){
      from=this.east;to=this.trailing
      start=528;duration=117
    }else{
      from=this.trailing;to=this.trailing-this.engine
      start=706;duration=37
    }
    const u=phase(t,start,duration)
    q.s=from+(to-from)*ease(u)
    q.speed=Math.abs(to-from)*6*u*(1-u)/duration
    q.acceleration=u>0&&u<1?Math.abs(to-from)*(6-12*u)/(duration*duration):0
    q.direction=Math.sign(to-from)
    q.detached=t>=110&&t<668
    q.motion=q.speed>0||state.doors>0&&state.doors<1
    q.head=t<56||q.detached||t>=695
    q.route.point(q.s,q)
  }
}
