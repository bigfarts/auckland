// Map a surveyed upper footbridge onto the same plan as the public
// pavement and the doorway. The bridge layer normally includes apron
// extensions and artificial end grades. Here both ends are measured.
export function entrySpan(route,points,at,u,start,end,high,low,half,gate,fall){
  const point=(v,h)=>{
    const [x,z]=at(u,v)
    return {x,z,y:h-.052}
  }
  points.splice(0,points.length,point(start,high),point(end,low))
  route.half=half
  route.crossfall=fall
  route.entry=Math.abs(gate-start)
}
