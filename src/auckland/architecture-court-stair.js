// The surveyed landing spans a setback. Its centre and the centre
// of the flight can differ from the inferred doorway. See
// scripts/auckland/rogers-access.md for the plan and height evidence.
import {structureStamp} from './architecture-plan-stamp.js'
import {entryPositions} from './architecture-threshold.js'
import {hasEntry} from './architecture-entrances.js'
import {landingLimits} from './architecture-landing.js'
import {measuredSides} from './architecture-street-cladding.js'
import {backLanes} from './streetscape-back-lanes.js'
import {trunkInPath} from './vegetation-measured.js'

const stairs=new Map([
  [4174434,{
    stamp:3905219861,lane:4174433,prior:10,previous:1.3337,edge:12,at:.356,
    l:-1.103,r:3.451,depth:.65,level:31.436,extent:1.877,count:4,
    behind:.798,turn:1.251
  }]
])

export function courtStair(world,m,f,lines){
  const q=stairs.get(m.id)
  if(!q||structureStamp(m.r)!==q.stamp||m.r[6]!==1||lines[q.prior]!==f.front||
    !Number.isFinite(f.door?.t)||Math.abs(f.door.t-q.previous)>.002||f.door.observed||
    f.garage||f.units||f.wing||f.court||f.slab||hasEntry(m)||measuredSides(m))return
  if(!backLanes(world,m.s).some(p=>p.backLane===q.lane&&!p.joined))return
  const e=lines[q.edge],{l,r,depth,extent,count,level}=q
  const {door,front}=entryPositions(world,m,lines,e,{t:q.at,w:f.door.w,inferred:true},
    null,f.period,f.neighbours)
  if(front!==e||!door||door.t!==q.at||door.observed)return
  const base=m.r[2]*.1,y=level-base,room=door.head-y
  const point=(u,v)=>[e.cx+e.nz*u+e.nx*v,e.cz-e.nx*u+e.nz*v]
  const grade=(u,v)=>world.terrain(...point(u,v))+.132
  const mid=(l+r)*.5,width=r-l-.142,run=(extent-depth)/count
  // Keep the measured landing and toe. Share the small difference
  // from the loaded terrain over the final riser and every tread.
  const ground=[l,mid,r].map(u=>grade(u,extent))
  const rise=(level-Math.max(...ground))/(count+1)
  if(!Number.isFinite(rise)||room<2.28||rise<.104||rise>.183||
    level-count*rise-Math.min(...ground)>.195)return
  for(const u of [l,mid,r]){
    if(grade(u,0)>level-.105||grade(u,depth)>level-.105)return
  }
  if(trunkInPath(...point(mid,0),...point(mid,extent),width*.5,world))return
  const plan={e,base,y,room,l,r,depth,width,count,run,rise,canopy:false,flush:true}
  if(landingLimits(world,m,{...plan,x:mid}))return
  const heel={mid,turn:q.turn,behind:q.behind}
  f.front=e
  f.door={...door,inferred:true,y,reach:depth}
  f.courtLanding={...plan,x:door.t,heel}
}
