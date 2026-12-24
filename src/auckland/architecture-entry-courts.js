import {gatedCourt,gatePaving} from './architecture-entry-gates.js'

// Ground observations for registered terrace elevations. The source is
// KartaView 3595337 (2020-05-17), contributor 40982 and Grab, CC BY-SA 4.0,
// with 2024 LINZ Auckland Part 1 point returns, BA31 2735. See
// scripts/auckland/terrace-courts.md for controls and visibility limits.
//
// Match the exact installed plan AND the registered opening, in centimetres.
// wall = [along, front, top elevation], bed = [depth, top elevation].
// The black rail is on the exposed side of the short flight. The flat row
// has a right turn and a raised front landing, unlike the gabled row.
const courts=new Map([
  [-827789815,[727520555,[
    [2,-904,1794,254,88,1853],
    [2,-454,1794,254,88,1853],
    [2,-4,1794,254,88,1853],
    [2,446,1794,254,88,1853],
    [2,896,1794,254,88,1853]
  ]]],
  [-827789818,[3650797147,[
    [1,-2,1755,112,84,1842,0,0],
    [5,5,1766,112,84,1840,0,0],
    [9,-3,1772,112,84,1833,0,0],
    [13,0,1781,112,84,1833,0,0],
    [17,-2,1786,112,131,1828,108,1772],
    [21,1,1798,112,131,1828,108,1766],
    [25,2,1805,112,131,1828,116,1763],
    [29,2,1808,112,131,1828,116,1760]
  ]]]
])

export function entryCourt(group,index,opening,s,grade,limit,lines){
  const record=courts.get(group.id)
  if(!record)return gatedCourt(group,s)
  if(record[0]!==group.stamp)return
  const row=record[1].find(([edge,x,y])=>edge===index&&opening.x===x&&opening.y===y)
  if(!row||limit<1.8)return
  const [,,,u,v,head,bed,top]=row
  const side=bed===undefined
  const {x,y,base}=s
  const depth=side?.982:.599
  const width=side?.882:s.width
  const originX=side?x+.702:x,originZ=side?.492:depth
  const end=d=>grade(originX+(side?d:0),originZ+(side?0:d))+.132
  // Preserve the door datum. The grid interpolates the adjacent bank, so
  // choose the number of exposed treads against the actual walking grade.
  let n=0,run=0,rise=0
  const max=side?.64:bed?1.285:.927
  for(;n<=7;n++){
    run=n?Math.min(side?.274:.247,max/n):0
    rise=(y-end(run*n))/(n+1)
    if(rise<.185)break
  }
  if(rise<.03||n>7||n&&run<.195)return
  const wall={x:x+u*.01,z:v*.01,y:head*.01-base,width:.906,depth:.415}
  const court={wall,runout:side?x+1.668:x}
  // The recess on the right belongs to the surveyed paved approach.
  // Its rear edge and depth follow the plan, including staggered gables.
  if(side?opening.x===896:index<29)court.recess=lines[index+2]
  if(bed)court.bed={l:wall.x+wall.width*.5,r:s.e.w*.5-.055,z:bed*.01,y:top*.01-base}
  if(side){
    Object.assign(s,{turn:1,originX,originZ,l:x-.823,r:originX})
  }
  Object.assign(s,{court,depth,width,count:n,run,rise})
}

// Continue the actual pavement up to the stairs and letterbox. The
// shallow beds remain open. Cover only the exposed parking recess,
// without assigning a garage, vehicle, driveway or new kerb cut.
export function courtPaving(q,emit){
  const s=q.unit.steps
  if(s.court.gate)return gatePaving(s.court.gate,emit)
  const {e,court:{wall,bed,recess}}=s,{foot}=q
  if(!foot)return
  const depth=(foot.bx-e.cx)*e.nx+(foot.bz-e.cz)*e.nz
  if(depth<1.53||depth>3.26)return
  const point=(x,z)=>[e.cx+e.nz*x+e.nx*z,e.cz-e.nx*x+e.nz*z]
  const left=s.turn?Math.max(-e.w*.5,s.x-.89):-e.w*.5
  const right=s.turn&&!recess?s.x+3.67:e.w*.5
  const bedEdge=wall.x+wall.width*.5
  function strip(a,b,d){
    emit(...point(a,d),...point(b,d),...point(b,depth),...point(a,depth))
  }
  strip(left,bedEdge,-.064)
  strip(bedEdge-.044,right,bed?bed.z+.312:wall.z-.05)
  if(recess){
    const width=(recess.u-e.cx)*e.nz-(recess.v-e.cz)*e.nx
    emit(recess.x,recess.z,recess.u,recess.v,...point(width+.074,depth),...point(right-.06,depth))
  }
  return true
}

// Reserve the masonry in the same frame used to draw it. Keep the open
// stair and the route around its foot outside all shadow and planting cuts.
export function courtWalls(b,s,out){
  const {e,court:{wall,bed}}=s
  function span(a,c,z,y,kind,v=z){
    const ax=e.cx+e.nz*a+e.nx*z,az=e.cz-e.nx*a+e.nz*z
    const bx=e.cx+e.nz*c+e.nx*v,bz=e.cz-e.nx*c+e.nz*v
    const x=(ax+bx)*.5,w=(az+bz)*.5
    out.push({x,z:w,ax,az,bx,bz,length:Math.hypot(c-a,v-z),kind,height:s.base+y-b.ground(x,w)-.132})
  }
  span(wall.x-wall.width*.5,wall.x+wall.width*.5,wall.z-wall.depth*.5,wall.y,'brick')
  if(bed)span(bed.l,bed.r,bed.z-.068,bed.y,'wall')
  if(s.court.gate)for(const r of s.court.gate.panels)span(r.x,r.u,r.z,r.y,'timber',r.v)
}
