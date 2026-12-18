// Scheduled tracks and walking destinations share their source with
// the simulation. GTFS stop pins alone can be in the water or on a roof.
import {shorePoint} from './ferry-slips.js'
import {portName} from './ferry-ride.js'

const networks=new WeakMap()
const empty={places:[],paths:[]}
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
  for(const {from,to,route,track} of sim.tracks){
    if(!track?.length)continue
    if(!served.has(from.id))served.set(from.id,new Set())
    if(!served.has(to.id))served.set(to.id,new Set())
    if(portName(from)!==portName(to))served.get(from.id).add(portName(to))
    // The reverse sailing shares the chart line.
    const key=[from.id,to.id].sort().join('/')
    if(drawn.has(key))continue
    drawn.add(key)
    const parts=[]
    for(let i=0;i<track.length-1;i+=48)parts.push(part(track,i,Math.min(track.length-1,i+48)))
    paths.push({from,to,route,track,parts})
  }
  const seen=new Set()
  for(const gate of sim.gates){
    const {stop}=gate
    if(!stop||seen.has(stop.id)||!served.has(stop.id))continue
    seen.add(stop.id)
    const name=stop.name
    const destinations=[...served.get(stop.id)].sort()
    const {x,z,r}=shorePoint(gate)
    const sub=destinations.length?'Ferries to '+destinations.join(', '):'Ferry arrival'
    places.push({name,sub,pier:stop,marker:true,
      x,z,pose:[gate.side*Math.PI-r,-.09]})
  }
  const built={paths,places,count:sim.tracks.length,gates:sim.gates.length}
  networks.set(sim,built)
  return built
}

export function sailingLines(ctx,sim,x,z,rx,rz,scale,mini,pick){
  const {paths}=ferryNetwork(sim)
  if(!paths.length||scale<.006)return
  const focus=pick?.pier?.id
  ctx.save()
  ctx.setLineDash([3.7/scale,4.3/scale])
  for(let pass=0;pass<(focus?2:1);pass++){
    ctx.beginPath()
    for(const {from,to,track,parts} of paths){
      if(pass&&from.id!==focus&&to.id!==focus)continue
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

// Record the actual painted icon hit boxes so a cluster of close piers
// at overview scales resolves to the same destination on tap as on screen.
export function ferrySymbols(ctx,sim,project,w,h,scale,mini,pick,layout){
  const {places}=ferryNetwork(sim)
  if(!places.length||scale<.009)return
  const {reserve,font,hits}=layout
  ctx.save()
  ctx.lineCap=ctx.lineJoin='round'
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='650 11px '+font
  const icons=[]
  for(const place of places){
    const [x,y]=project(place.x,place.z)
    const radius=mini?6:scale>.037?9:6.5
    if(x<radius||x>w-radius||y<radius||y>h-radius)continue
    if(!reserve(x,y,radius+2,radius+2))continue
    icons.push({x,y,place,radius})
    hits?.push({x,y,place,r:radius+5})
  }
  for(const {x,y,place,radius} of icons){
    ctx.save()
    ctx.translate(x,y);ctx.scale(radius/9,radius/9)
    ctx.fillStyle='#075d78';ctx.strokeStyle='#fff';ctx.lineWidth=1.45
    ctx.beginPath();ctx.arc(0,0,9,0,2*Math.PI);ctx.fill();ctx.stroke()
    ctx.beginPath();ctx.moveTo(-3.5,-1);ctx.lineTo(-3.5,-4);ctx.lineTo(3.5,-4);ctx.lineTo(3.5,-1)
    ctx.moveTo(0,-4);ctx.lineTo(0,-5.5);ctx.stroke()
    ctx.beginPath();ctx.moveTo(-5,.7);ctx.lineTo(0,-1.3);ctx.lineTo(5,.7)
    ctx.lineTo(3.3,4);ctx.lineTo(0,3);ctx.lineTo(-3.3,4);ctx.closePath()
    ctx.fillStyle='#fff';ctx.fill()
    ctx.beginPath();ctx.moveTo(-4.6,5.1);ctx.lineTo(4.6,5.1);ctx.lineWidth=1;ctx.stroke()
    ctx.restore()
    if(mini||scale<.046)continue
    const stop=place.pier
    const name=scale>.26&&/Pier \d+$/.test(stop.name)?'Pier '+stop.platform:portName(stop)
    const l=.5*ctx.measureText(name).width
    for(const [u,v] of [[x,y-18],[x,y+18],[x-l-14,y],[x+l+14,y]]){
      if(u<l+5||u>w-l-5||v<10||v>h-10||!reserve(u,v,l+5,9))continue
      ctx.strokeStyle='#f6fcff';ctx.lineWidth=3.5;ctx.strokeText(name,u,v)
      ctx.fillStyle='#08506a';ctx.fillText(name,u,v)
      hits?.push({x:u,y:v,place,w:l+3,h:9})
      break
    }
  }
  if(scale>.033)for(const boat of sim.active){
    if(boat.berthed)continue
    const [x,y]=project(boat.x,boat.z)
    if(x<0||x>w||y<0||y>h||!reserve(x,y,5,6))continue
    ctx.save();ctx.translate(x,y);ctx.rotate(boat.r)
    ctx.beginPath();ctx.moveTo(0,-6.5);ctx.lineTo(3.36,-3)
    ctx.lineTo(3.36,5);ctx.lineTo(-3.36,5);ctx.lineTo(-3.36,-3);ctx.closePath()
    ctx.fillStyle='#075776';ctx.strokeStyle='#fcfefe';ctx.lineWidth=1.7;ctx.stroke();ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}
