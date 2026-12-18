// A tree crown beside Te Ara I Whiti can be metres above its root,
// level with the light rails. Preserve height and longitudinal spread
// while pruning only across the elevated cycleway. Plants well below
// the concrete soffit and those above the lights are left untouched.
import {clamp} from './world.js'
import {species} from './vegetation-species.js'
const screens=new WeakMap()

function spans(bridges){
  if(screens.has(bridges))return screens.get(bridges)
  const list=[]
  for(const parts of bridges.owners.values()){
    for(const segment of parts)if(segment.route.pink)list.push(segment)
  }
  screens.set(bridges,list)
  return list
}

const slender=new Set(['kiokio','astelia','iris','sedge','flax','pukio','toetoe'])
const bush=new Set(['thicket','broad','coast','rock','verge','lime','plane','bush','podocarp'])
export function lightpathVerge(b){
  if(b.ox>792||b.oz>353||b.ox+b.size<501||b.oz+b.size< -275)return
  const routes=spans(b.region.bridges).filter(e=>Math.abs(e.x-b.cx)<b.size*.5+26&&Math.abs(e.z-b.cz)<b.size*.5+26)
  if(!routes.length)return
  for(const t of b.crowns){
    const x=b.ox+t.x,z=b.oz+t.z
    const radius=Math.max(t.rx,t.rz)
    let distance=1.712*radius+Math.hypot(t.dx,t.dz)+.717,edge,normal
    for(const e of routes){
      const u=x-e.a.x,v=z-e.a.z,f=clamp(u*e.tx+v*e.tz,0,e.d)
      const gap=Math.hypot(u-e.tx*f,v-e.tz*f)-e.route.half
      if(gap>=distance)continue
      const above=e.a.y+(e.b.y-e.a.y)*f/e.d-t.y
      if(above< -3.66||above>1.208*t.h+1.392)continue
      distance=gap
      normal=u*e.tz-v*e.tx<0?-1:1
      edge=e
    }
    if(!edge)continue
    const {tx,tz}=edge
    const form=species(t),woody=bush.has(form)
    const free=distance-.279
    const half=free/(slender.has(form)?1.269:woody?1.39:1.591)
    const away=(t.dx*tz-t.dz*tx)*normal
    if(radius<=half&&away>=-.071)continue
    const along=t.dx*tx+t.dz*tz
    const lean=woody?clamp(.341*(radius-half),.163,t.h*.176):.041*t.h
    const out=Math.max(lean,away)
    const turn=t.key%2?Math.PI:0
    t.yaw=Math.atan2(-tz,tx)+turn
    t.dx=tx*along+tz*out*normal
    t.dz=tz*along-tx*out*normal
    t.rz=Math.max(.113,Math.min(t.rz,half))
    if(woody&&t.h>5.912)t.raised=true
  }
}

