// Scheduled tracks and walking destinations share their source with
// the simulation. GTFS stop pins alone can be in the water or on a roof.
import {shorePoint} from './ferry-slips.js'
import {portName} from './ferry-ride.js'

const networks=new WeakMap()
const empty={places:[],paths:[]}
// One stop code at Kennedy Point serves two different landings. Keep
// the GTFS ID for the timetable but target the correct walk-on gate.
const landing=(stop,vehicle)=>stop.id+(vehicle?'/drive-on':'')
const port=stop=>portName(stop).replace(/ Sealink$/i,'')
function part(track,start,end){
  let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity
  for(let i=start;i<=end;i++){
    const [x,z]=track[i]
    a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)
  }
  return {a,b,c,d,start,end}
}
export function ferryNetwork(sim){
  if(!sim?.tracks?.length||!sim.gates?.length)return empty
  const cached=networks.get(sim)
  if(cached&&cached.count===sim.tracks.length&&cached.gates===sim.gates.length)return cached
  const paths=[],places=[],served=new Map(),drawn=new Set()
  for(const {from,to,route,track,vehicle=false} of sim.tracks){
    if(!track?.length)continue
    const a=landing(from,vehicle),b=landing(to,vehicle)
    if(!served.has(a))served.set(a,new Set())
    if(!served.has(b))served.set(b,new Set())
    if(port(from)!==port(to))served.get(a).add(port(to))
    // The reverse sailing shares the chart line.
    const key=[a,b].sort().join('/')
    if(drawn.has(key))continue
    drawn.add(key)
    const parts=[]
    for(let i=0;i<track.length-1;i+=48)parts.push(part(track,i,Math.min(track.length-1,i+48)))
    paths.push({from,to,route,track,parts,vehicle})
  }
  const seen=new Set()
  for(const gate of sim.gates){
    const {stop,vehicle=false}=gate
    if(!stop)continue
    const id=landing(stop,vehicle)
    if(seen.has(id)||!served.has(id))continue
    seen.add(id)
    const island=stop.code==='9793'
    const name=island?'Kennedy Point '+(vehicle?'car':'passenger')+' ferry':
      stop.name.replace(/Sealink/ig,'SeaLink')
    const destinations=[...served.get(id)].sort().join(', ')
    const {x,z,r}=shorePoint(gate)
    const sub=island?'SeaLink · Waiheke to '+destinations:
      vehicle?'Car ferry to '+destinations+', Waiheke':
      destinations?'Ferries to '+destinations:'Ferry arrival'
    places.push({name,sub,pier:{...stop,name},vehicle,marker:true,
      x,z,pose:[gate.side*Math.PI-r,-.09]})
  }
  const built={paths,places,count:sim.tracks.length,gates:sim.gates.length}
  networks.set(sim,built)
  return built
}

export function sailingLines(ctx,sim,x,z,rx,rz,scale,mini,pick){
  const {paths}=ferryNetwork(sim)
  if(!paths.length||scale<.006)return
  const focus=pick?.pier&&landing(pick.pier,pick.vehicle)
  ctx.save()
  ctx.setLineDash([3.7/scale,4.3/scale])
  for(let pass=0;pass<(focus?2:1);pass++){
    ctx.beginPath()
    for(const {from,to,track,parts,vehicle} of paths){
      if(pass&&landing(from,vehicle)!==focus&&landing(to,vehicle)!==focus)continue
      let prev=-1
      for(const {a,b,c,d,start,end} of parts){
        if(a>x+rx||c<x-rx||b>z+rz||d<z-rz)continue
        if(prev!==start)ctx.moveTo(...track[start])
        for(let i=start+1;i<=end;i++)ctx.lineTo(...track[i])
        prev=end
      }
    }
    ctx.strokeStyle=pass?'#095574':mini?'#a6e2eaad':focus?'#297b9c66':'#267895bd'
    ctx.lineWidth=(pass?2.3:mini?1.16:scale>.04?1.54:1.21)/scale
    ctx.stroke()
  }
  ctx.restore()
}
