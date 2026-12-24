import {edges,roof,edgeLevel} from './roofs.js'
import {setbackRing,setbackDistance} from './architecture-setback-plan.js'

// Both sets of measured ridges use the origin of the complete ground
// footprint. The upper ring is a separate inset in that same frame.
export function setbackRoof(b,row,outline,lines,base,style,tint,skin='roof'){
  function cover(ring,walls,p){
    const tile=skin==='panTiles'&&Math.abs(p.survey?.[1]??0)<17?'roof':skin
    return roof(b,ring,[],walls,base+p.wall,base+p.peak,style,tint,b.level<2,tile,p.survey,outline)
  }
  const ring=setbackRing(row,outline),walls=edges(ring)
  const lower=cover(outline,lines,row.low),upper=cover(ring,walls,row.high)
  const distance=(x,z)=>setbackDistance(ring,x,z)
  const top=(x,z)=>(distance(x,z)>0?upper:lower)(x,z)
  // Perimeter openings all meet the lower eaves. Only roof fittings need
  // the surface on both sides of the interior change of level.
  Object.assign(top,upper,{distance})
  lower.setback={walls,upper,top}
  return lower
}

// Keep the wall continuous behind every valley, but fit the windows
// above the highest part of the skirt underneath their wall. No riser
// depends on the observer or on which detail level was drawn first.
export function setbackWall(lower,e,base){
  const {upper}=lower.setback
  const h=edgeLevel(e,upper)-base
  let peak=-Infinity
  for(const t of lower.bends?.(e)??[0,1]){
    peak=Math.max(peak,lower(e.x+t*(e.u-e.x),e.z+t*(e.v-e.z))-base)
  }
  return {h,start:Math.max(h-2.816,peak-.316),foot:lower.wall-base-.041}
}
