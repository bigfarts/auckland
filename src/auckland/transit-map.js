import {serving} from './rail-map.js'
import {trainStations} from './station-index.js'
import {viewpoints,asPlace} from './viewpoints.js'
import {ferryNetwork} from './ferry-map.js'
import {portName} from './ferry-ride.js'

// New Lynn has its own surveyed station model. Its guide pose and the
// other platform landings are also the map's destinations, so clicking
// an underground station doesn't put the walker on the road above it.
export const railPlaces=[asPlace(viewpoints[3]),...trainStations].map(p=>({
  ...p,station:true,marker:true,title:p.name.replace(/ Station$/,''),lines:serving(p.name.replace(/ Station$/,''))
}))

const trainBlue='#243b72'
function train(ctx){
  ctx.lineWidth=1.5;ctx.strokeStyle='#fff';ctx.fillStyle=trainBlue
  ctx.beginPath();ctx.roundRect(-9,-9,18,18,5.2);ctx.fill();ctx.stroke()
  ctx.fillStyle='#fff'
  ctx.beginPath();ctx.roundRect(-5.05,-6.1,10.1,10.2,2.5);ctx.fill()
  ctx.beginPath();ctx.moveTo(-2.47,3.4);ctx.lineTo(-4.6,6.15)
  ctx.moveTo(2.47,3.4);ctx.lineTo(4.6,6.15);ctx.stroke()
  ctx.fillStyle=trainBlue
  ctx.beginPath();ctx.roundRect(-3.82,-4.09,7.64,3.76,.8);ctx.fill()
  for(const k of [-1,1]){
    ctx.beginPath();ctx.arc(k*2.75,1.78,.95,0,Math.PI*2);ctx.fill()
  }
}
function ferry(ctx){
  ctx.fillStyle='#075d78';ctx.strokeStyle='#fff';ctx.lineWidth=1.45
  ctx.beginPath();ctx.arc(0,0,9,0,2*Math.PI);ctx.fill();ctx.stroke()
  ctx.beginPath();ctx.moveTo(-3.5,-1);ctx.lineTo(-3.5,-4);ctx.lineTo(3.5,-4);ctx.lineTo(3.5,-1)
  ctx.moveTo(0,-4);ctx.lineTo(0,-5.5);ctx.stroke()
  ctx.beginPath();ctx.moveTo(-5,.7);ctx.lineTo(0,-1.3);ctx.lineTo(5,.7)
  ctx.lineTo(3.3,4);ctx.lineTo(0,3);ctx.lineTo(-3.3,4);ctx.closePath()
  ctx.fillStyle='#fff';ctx.fill()
  ctx.beginPath();ctx.moveTo(-4.6,5.1);ctx.lineTo(4.6,5.1);ctx.lineWidth=1;ctx.stroke()
}

function label(place,scale){
  if(place.station)return place.title
  const stop=place.pier
  if(scale>.26&&/Pier \d+$/.test(stop.name))return 'Pier '+stop.platform
  return portName(stop)
}

// A station may be underneath the player or the selected point. In that
// case keep the location pin visible and offset the symbol a short way.
function symbolSlot(x,y,r,w,h,reserve,anchor){
  const fits=(u,v)=>u>=r+1&&u<=w-r-1&&v>=r+1&&v<=h-r-1&&reserve(u,v,r+1.5,r+1.5)
  if(fits(x,y))return [x,y]
  if(!anchor)return
  // At an interchange put each mode on its own side of the shared
  // point. Favor the original position over obscuring another stop.
  const a=x-anchor[0],b=y-anchor[1]
  const d=r+16
  const candidates=[[d,0],[-d,0],[0,-d],[0,d],[d,d],[-d,d],[d,-d],[-d,-d]]
  const gap=([u,v])=>Math.hypot(u-a,v-b)
  if(Math.hypot(a,b)>.15)candidates.sort((left,right)=>gap(left)-gap(right))
  for(const [dx,dy] of candidates){
    const u=anchor[0]+dx,v=anchor[1]+dy
    if(Math.hypot(u-x,v-y)<=d*1.46&&fits(u,v))return [u,v]
  }
}

export function transitHit(hits,x,y){
  let nearest,closest=Infinity
  for(const item of hits){
    const dx=x-item.x,dy=y-item.y
    const d=Math.hypot(dx,dy)
    if(item.r?d<=item.r:Math.abs(dx)<=item.w&&Math.abs(dy)<=item.h){
      if(d<closest){nearest=item.place;closest=d}
    }
  }
  return nearest
}

// Reserve icons first, then labels, ahead of road names. Hit areas use
// the actual painted bounds including labels and offset icons.
export function transitSymbols(ctx,sim,project,w,h,scale,mini,layout){
  const {reserve,font,hits,pick,here,shown,labels}=layout
  const {places}=ferryNetwork(sim)
  const radius=mini?7.65:scale<.007?2.95:scale<.015?4:scale<.031?7.9:10.25
  const cursor=pick&&project(pick.x,pick.z)
  const candidates=[]
  for(const group of [railPlaces,places])for(const place of group){
    const [x,y]=project(place.x,place.z)
    if(x<0||x>w||y<0||y>h)continue
    const selected=!!pick&&pick.name===place.name&&pick.x===place.x&&pick.z===place.z
    const distance=Math.hypot(x-here[0],y-here[1])
    candidates.push({place,x,y,distance,selected})
  }
  if(!candidates.length&&!sim?.active?.length)return
  candidates.sort((a,b)=>b.selected-a.selected||Number(!!b.place.station)-Number(!!a.place.station)||a.distance-b.distance)
  const icons=[],ports=new Set()
  for(const {place,x,y,distance,selected} of candidates){
    const port=place.pier&&portName(place.pier)
    if(port&&scale<.135&&ports.has(port))continue
    let anchor
    if(distance<radius+14)anchor=here
    else if(cursor&&Math.hypot(x-cursor[0],y-cursor[1])<radius+14)anchor=cursor
    else if(scale>=.017&&!mini){
      const adjacent=icons.find(i=>!!i.place.station!==!!place.station&&
        Math.max(Math.abs(x-i.x),Math.abs(y-i.y))<2*radius+3)
      if(adjacent)anchor=[adjacent.x,adjacent.y]
    }
    const slot=symbolSlot(x,y,radius,w,h,reserve,anchor)
    if(!slot)continue
    if(port)ports.add(port)
    const [u,v]=slot
    icons.push({place,x:u,y:v,dx:x-u,dy:y-v,selected})
    hits?.push({x:u,y:v,place,r:radius+5})
    shown?.push(place.name)
  }
  ctx.save()
  ctx.lineCap=ctx.lineJoin='round'
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='650 '+(mini?10:scale>.08?12:11)+'px '+font
  for(const {x,y,dx,dy,place,selected} of icons){
    const colour=place.station?trainBlue:'#075d78'
    ctx.save()
    ctx.translate(x,y)
    if(dx||dy){
      ctx.strokeStyle=mini?'#dfeafa':'#ffffff'
      ctx.lineWidth=3
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(dx,dy);ctx.stroke()
      ctx.strokeStyle=colour;ctx.lineWidth=1.45;ctx.stroke()
    }
    if(selected){
      ctx.beginPath();ctx.arc(0,0,radius+3.65,0,Math.PI*2)
      ctx.fillStyle='#e36332';ctx.strokeStyle='#fff';ctx.lineWidth=1.6;ctx.fill();ctx.stroke()
    }
    if(radius<6){
      ctx.beginPath();ctx.arc(0,0,radius,0,2*Math.PI)
      ctx.fillStyle=colour;ctx.strokeStyle='#fff';ctx.lineWidth=1.25
      ctx.fill();ctx.stroke()
    }else{
      ctx.scale(radius/9,radius/9)
      if(place.station)train(ctx)
      else ferry(ctx)
    }
    ctx.restore()
    if(scale<.014||mini&&!place.station)continue
    const name=label(place,scale),l=ctx.measureText(name).width*.5
    if(labels.has(name))continue
    const pad=radius+(selected?13.5:10.5)
    for(const [u,v] of [[x,y-pad],[x,y+pad],[x-l-pad+4,y],[x+l+pad-4,y]]){
      if(u<l+5||u>w-l-5||v<10||v>h-10||!reserve(u,v,l+3.5,8))continue
      ctx.strokeStyle=mini?'#16312e':'#f8f9f7';ctx.lineWidth=mini?2.8:3.5
      ctx.strokeText(name,u,v)
      ctx.fillStyle=mini?'#f4f8ff':colour;ctx.fillText(name,u,v)
      labels.add(name)
      hits?.push({x:u,y:v,place,w:l+3,h:9})
      break
    }
  }
  if(sim?.active&&scale>.033)for(const boat of sim.active){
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
