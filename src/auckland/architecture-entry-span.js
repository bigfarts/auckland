// Map a surveyed upper footbridge onto the same plan as the public
// pavement and the doorway. The bridge layer normally includes apron
// extensions and artificial end grades. Here both ends are measured.
export function entrySpan(route,points,at,u,start,end,high,low,half,gate,fall,screen){
  const point=(v,h)=>{
    const [x,z]=at(u,v)
    return {x,z,y:h-.052}
  }
  points.splice(0,points.length,point(start,high),point(end,low))
  route.half=half
  route.crossfall=fall
  route.entry=Math.abs(gate-start)
  if(screen)route.screen=screen
}

// An open porch is generally wider and higher than the projected OSM
// footpath. Measure the actual outer rail or screen, preserving room
// for lower branches under elevated landings and for foliage overhead.
export function approachClearance(world,r,x,z,add){
  const key=Math.floor((r.ax+r.bx)/120)*32768+Math.floor((r.az+r.bz)/120)
  const options=world.bridges?.cells?.get(key)
  if(!options)return false
  for(const {route,a,b} of options){
    if(!route.entry||route.id!==r.id)continue
    const dx=b.x-a.x,dz=b.z-a.z
    const t=Math.min(1,Math.max(0,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)))
    const u=a.x+t*dx-x,v=a.z+t*dz-z
    const d=Math.hypot(u,v)
    if(d<.01)continue
    const y=a.y+(b.y-a.y)*t+.052
    const w=route.half+(route.screen?.lip??.212)
    add(u/d,v/d,d-w-.137,y-.51,route.screen?.eave??y+2.409,false,true)
    return true
  }
  return false
}
