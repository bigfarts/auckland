// Replay the actual pedestrian and vehicle planners, the recessed
// aperture, its walkable lip and the unchanged distant shell.
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {gardenStamp} from '../src/auckland/architecture-garden-entry.js'
import {yardStamp} from '../src/auckland/architecture-yard-opening.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {frontagePlan,accessPaths,blockedCrossing} from '../src/auckland/streetscape-access.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {crossingObservation} from '../src/auckland/streetscape-vehicle-survey.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {nearSegment} from '../src/auckland/world.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {clearShutter} from '../scripts/auckland/driveway-shutter.mjs'

function clear(world,m,link,screens,paths){
  const {ax,az,bx,bz,half}=link
  const radius=link.drive?half-.155:.406
  if(trunkInPath(ax,az,bx,bz,radius,world))return 'trunk'
  if(link.drive&&blockedCrossing(world,link))return 'fixture'
  const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.26)
  for(let i=0;i<=n;i++){
    const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n
    if(world.blocked(x,z,radius,p=>p.id!==m.id))return 'plan'
    if(screens.some(p=>nearSegment(x,z,p.ax,p.az,p.bx,p.bz)<radius*radius))return 'fence'
    if(paths.some(p=>p!==link&&p.drive&&nearSegment(x,z,p.ax,p.az,p.bx,p.bz)<
       (radius+p.half-.08)**2))return 'path'
  }
}

function slab(packet,m,g){
  const lip=packet.gardenSteps?.find(p=>p.lip)
  if(!lip||Math.abs(lip.half-(g.w+.121)*.5)>.0001)return false
  const steps=new GardenSteps()
  steps.rebuild([packet])
  for(const u of [-.82,0,.82]){
    let previous
    for(let k=0;k<=12;k++){
      const v=.03+.086*k,t=g.w*.5*u
      const y=steps.at(g.x+g.nx*v+g.nz*t,g.z+g.nz*v-g.nx*t)
      if(!Number.isFinite(y)||Math.abs(y-previous)>.108||
        !k&&Math.abs(y-(m.r[2]*.1+g.y))>.19)return false
      previous=y
    }
  }
  return true
}

const tiny=(world,m,level)=>new District(world,m.x-.01,m.z-.01,.02,level,1)
export function layoutOf(world,m){
  const b=tiny(world,m,0),f=frontage(b,m),q=frontagePlan(b,m)
  const g=f?.garage,d=f?.door
  if(!g||!q?.drive||!f.near||q.observed||q.shared||q.unit||q.terraces||q.lane||q.lot?.guide?.trace||
    q.lot?.guide?.apron||crossingObservation(q))return 'registration'
  const p=q.drive
  if(p.side||p.joined||p.observed||p.pad||p.landing||p.fullPaving||
    Math.hypot(p.ax-g.x,p.az-g.z)>.045||p.half<g.w*.5-.027)return 'drive'
  if(q.foot&&(q.foot.observed||q.foot.joined||q.foot.lawnStart!=null||q.foot.entranceWalk!=null))return 'walk'
  const state=walkState(world,m,f,q)
  if(!state)return 'steps'
  return {state,f,q,stamp:d?gardenStamp(m,f):yardStamp(m,f)}
}

export function walkState(world,m,f,q){
  const d=f.door,steps=d&&stepPlan(world,m,f)
  if(d&&(!steps||steps.room<1.97))return
  return JSON.stringify({
    street:q.road.id,door:d,foot:q.foot,
    landing:steps&&[steps.x,steps.y,steps.width,steps.l,steps.r,steps.run,steps.count,steps.rise,
      steps.turn,steps.depth,steps.canopy,steps.flush]
  })
}

export function driveClearance(world,m,prior,record){
  const current=layoutOf(world,m)
  if(typeof current==='string')return current
  if(current.state!==prior.state)return 'changed walk'
  const {f,q}=current,{garage:g}=f
  if(Math.abs(g.t-record[1]*.01)>.001||Math.abs(g.w-record[2]*.01)>.001)return 'position'
  return verifyBay(world,m,current,prior.far)
}

export function verifyBay(world,m,current,far){
  const {f,q}=current
  const g=f.garage||f.wing.garage,p=q.drive
  const x=(p.ax+p.bx)*.5,z=(p.az+p.bz)*.5
  const size=Math.hypot(p.ax-p.bx,p.az-p.bz)+.1
  const area=new District(world,x-size*.5,z-size*.5,size,0,1)
  const screens=boundaryRuns(area,10),paths=accessPaths(area,10)
  for(const leg of [p,q.foot]){
    if(!leg)continue
    if(!paths.includes(leg))return 'missing path'
    const failure=clear(world,m,leg,screens,paths)
    if(failure)return failure
  }
  for(const level of [0,1,2]){
    const b=tiny(world,m,level)
    homes(b)
    const packet=b.finish()
    if(!packet.parts.length||packet.parts.some(a=>!a.p.every(Number.isFinite)))return 'mesh'
    if(level===2){
      if(JSON.stringify(packet.parts)!==far)return 'far geometry'
    }else{
      if(!clearShutter(packet,m,g))return 'shutter'
      if(!slab(packet,m,g))return 'slab'
    }
  }
  return current
}

export function originalLayout(world,m){
  const prior=layoutOf(world,m)
  if(typeof prior==='string')return prior
  for(const level of [0,1,2]){
    const b=tiny(world,m,level)
    homes(b)
    const data=b.finish()
    if(level===2)prior.far=JSON.stringify(data.parts)
    else if(!clearShutter(data,m,prior.f.garage))return 'prior aperture'
  }
  return prior
}
