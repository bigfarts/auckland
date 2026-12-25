// Check the actual aperture and all registered pedestrian and vehicle
// connections, including those assigned to a neighbouring property.
import {nearSegment} from '../src/auckland/world.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {stepPlan,stoopHeight} from '../src/auckland/architecture-steps.js'
import {directApron} from '../src/auckland/architecture-garage-grade.js'
import {clearShutter,closedBay} from '../scripts/auckland/driveway-shutter.mjs'

const signature=e=>[e.ax,e.az,e.bx,e.bz,e.half,e.kind,e.height,e.drive,e.driveTone,e.joined,
  e.courtHouse,e.lawnStart,e.entranceWalk,e.gateStation,e.t,e.slab,e.slot,e.maskOnly]
function hits(runs,x,z,r){
  return runs.some(e=>nearSegment(x,z,e.ax,e.az,e.bx,e.bz)<r*r)
}

export function reviewShutter(world,m,prior=null){
  const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
  const f=frontage(b,m),q=frontagePlan(b,m)
  if(!f?.door||q?.drive||q?.shared||q?.unit||q?.observed||f.approach)return 'access'
  const d=f.door,g=prior?.old??f.garage
  if(!g?.inferred||!prior&&f.near&&directApron(world,m,g,f.near.road))return 'apron'
  if(prior&&(f.garage||!f.gardenFront))return 'active'
  const steps=stepPlan(world,m,f)
  if(!steps||steps.room<1.97)return 'landing'
  const screens=boundaryRuns(b,17)
  const paths=accessPaths(b,17)
  for(let reach=.27;reach<=1.191;reach+=.227){
    const x=d.x+d.nx*reach,z=d.z+d.nz*reach
    if(hits(screens,x,z,.386)||world.blocked(x,z,.225))return 'threshold'
  }
  if(q?.foot){
    const {ax,az,bx,bz}=q.foot
    const n=Math.ceil(Math.hypot(ax-bx,az-bz)/.29)
    for(let i=0;i<=n;i++){
      const u=i/n
      if(hits(screens,ax+u*(bx-ax),az+u*(bz-az),.393))return 'pedestrian gate'
    }
  }
  for(const p of paths){
    if(!p.drive)continue
    for(let reach=.21;reach<3.98;reach+=.36){
      if(nearSegment(g.x+g.nx*reach,g.z+g.nz*reach,p.ax,p.az,p.bx,p.bz)<
         (p.half+g.w*.5-.14)**2)return 'overlapping drive'
    }
  }
  const heights=[.085,.32,.57].map(v=>stoopHeight(world,m,d.x+v*d.nx,d.z+v*d.nz))
  if(!Number.isFinite(heights[0]))return 'threshold level'
  const state=JSON.stringify({
    door:d,heights,stairs:[steps.x,steps.y,steps.l,steps.r,steps.depth,steps.width,steps.count,
      steps.run,steps.rise,steps.turn,steps.canopy,steps.originX,steps.originZ,steps.flush],
    screens:screens.map(signature),links:paths.map(signature),cuts:paths.garageCuts?.map(signature),
    foot:q?.foot&&signature(q.foot),road:q?.road.id
  })
  if(prior&&state!==prior.state)return 'changed walk or screen'
  for(const level of [0,1]){
    const view=level?new District(world,m.x-.01,m.z-.01,.02,1,1):b
    homes(view)
    const detail=frontage(view,m)
    if(JSON.stringify(detail?.garage)!==JSON.stringify(f.garage)||
      JSON.stringify(detail?.door)!==JSON.stringify(d))return 'inconsistent layout'
    const packet=view.finish()
    if(!packet.parts.length||packet.parts.some(p=>!p.p.every(Number.isFinite)))return 'mesh'
    if(prior){
      if(clearShutter(packet,m,g)||!closedBay(packet,m,g))return 'incomplete wall'
    }else if(!clearShutter(packet,m,g))return 'old geometry'
  }
  return {old:g,door:d,state}
}
