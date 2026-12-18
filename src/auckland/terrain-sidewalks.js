// Some bridge widths include both the road and its kerbside pavement.
// Keep the continuous supporting slab, then expose the footway and move
// seal markings and wheel paths inboard together. See terrain-sidewalks.mjs.
import {pavementY,pavementEdge,laneOffsets} from './terrain-sidewalk-data.js'

export function applyPavement(route,points){
  const {id}=route
  const h=pavementY.get(id)
  if(h?.length===points.length){
    points.forEach((p,i)=>p.y=h[i]*.001)
    const pair=pavementEdge.get(id)
    if(pair){
      route.roadBelow=pair[0]
      route.kerbSide=-pair[1]
    }
  }
  const offsets=laneOffsets.get(id)
  if(offsets){
    const [left,right]=offsets
    route.lining={centre:(right-left)*.0005,half:(right+left)*.0005}
  }
}

export function bridgeKerb(b,s,radius,strip){
  const {a,b:end,d,route}=s
  const sign=route.kerbSide
  const edge=sign*radius
  const inner=edge-sign*.143
  // Light concrete arris and dark longitudinal saw cut. Stay below
  // the raised join for walkers, including the ramp to each approach.
  strip(Math.min(edge,inner),Math.max(edge,inner),.007,.007,0xcac9bf,'kerb')
  if(b.level===2)return
  strip(inner-.011,inner+.011,.008,.008,0x777871)
  if(route.k!==12||b.level)return
  // The joints are spaced along the entire mapped way. A change of
  // sampling interval or a streaming boundary should not restart them.
  function point(u,o){
    const f=(u-a.len)/d
    return [a.x+(end.x-a.x)*f+(a.nx+(end.nx-a.nx)*f)*o,
      a.y+(end.y-a.y)*f+.055,
      a.z+(end.z-a.z)*f+(a.nz+(end.nz-a.nz)*f)*o]
  }
  const l=Math.min(inner,-edge)+.035,r=Math.max(inner,-edge)-.035
  for(let u=Math.ceil((a.len-.18)/2.162)*2.162+.18;u<end.len;u+=2.162){
    b.face('paint',0x9a9a91,point(u-.008,l),point(u+.008,l),point(u+.008,r),point(u-.008,r))
  }
}
