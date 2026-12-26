// Only inconclusive, generated bays qualify. Leave a subsequently
// mapped drive, measured opening or changed plan in control.
import entries from './architecture-garden-data.js'
import {driveSurvey} from './streetscape-multiple-drive-data.js'
import closed from './architecture-closed-drives.js'
import widths from './architecture-width-data.js'
import projections from './architecture-projected-data.js'
import unserved from './architecture-unserved-data.js'
import blocked from './architecture-blocked-shutters.js'
import planted from './architecture-planted-drives.js'
import {vehicleReading} from './streetscape-vehicle-survey.js'
import {registeredFront} from './architecture-survey-plan.js'
import {measuredSides,sampledTones} from './architecture-street-cladding.js'
import {vehicleAccess} from './streetscape-verge.js'
import bays from './architecture-driveway-data.js'
import approaches from './architecture-entry-bays.js'
import aprons from './architecture-lane-apron-data.js'
import garageSides from './architecture-garage-data.js'
import {hasEntry} from './architecture-entrances.js'
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'
import {entryPositions} from './architecture-threshold.js'

export function gardenStamp(m,f){
  const {front:e,garage:g,door:d}=f,road=f.near?.road
  let h=structureStamp(m.r)
  for(const v of [m.id,m.r[3],m.r[4],m.r[6],m.r[7],m.r[8],road?.id??0,road?laneStamp(road.r):0,
    e.cx*100,e.cz*100,e.nx*1000,e.nz*1000,e.w*100,g.t*1000,g.w*1000,d.t*1000,d.w*1000]){
    h=Math.imul(h^Math.round(v),16777619)
  }
  return h>>>0
}

// A private lane can be added without changing the public street
// referenced by the house. Do not retire a bay if that has happened.
function stillUnserved(world,m,f,record){
  const {x,z,nx,nz,t,inferred}=f.garage,e=f.front
  if(!inferred||m.id<=0||m.r[6]!==1||m.r[9]||m.r[10]?.length||m.r[11]?.length||
    f.slab||measuredSides(m)||nx!==e.nx||nz!==e.nz||
    Math.hypot(x-e.cx-t*nz,z-e.cz+t*nx)>.001)return false
  if(world.roadAt(x+nx*2.72,z+nz*2.72,5.31,vehicleAccess)||
    world.roadAt(x+nx*2.15,z+nz*2.15,2.37,r=>r.k>=3&&r.k<=9&&!(r.flags&6)))return false
  if(record===planted.get(m.id)){
    // A newly mapped lane at either end or anywhere along the former
    // inferred driveway supersedes the surface estimate.
    if(!f.near||!m.s?.b?.includes(m.r)||vehicleReading(m))return false
    const dx=record[1]*.01,dz=record[2]*.01,half=record[3]*.01
    const run=Math.hypot(dx,dz)
    for(let h=2;h<run-1;h+=1){
      if(world.roadAt(x+h*dx/run,z+h*dz/run,half+.8,vehicleAccess,true))return false
    }
    return true
  }
  if(record.length===1)return true
  // A narrow gap between standing homes is only conclusive while
  // both surveyed plans are still present.
  for(const n of world.houses(x+nx*2.4,z+nz*2.4,4.5,true)){
    if(n.id!==record[1])continue
    return n.r[6]===1&&n.r[3]>=25&&!n.r[9]&&!n.r[10]?.length&&
      !n.r[11]?.length&&structureStamp(n.r)===record[2]
  }
  return false
}

// The original private lane can still serve a front door four or
// five metres away from a speculative second driveway. Keep it, but
// don't carve a new crossing through the standing boundary beside it.
function closedCrossing(world,m,f,record){
  const {front:e,garage:g,door:d}=f
  if(!f.near||f.slab||d.observed||m.id<=0||![1,2].includes(m.r[6])||
    m.r[9]||m.r[10]?.length||m.r[11]?.length||widths.has(m.id)||projections.has(m.id)||measuredSides(m)||
    g.nx!==e.nx||g.nz!==e.nz||Math.hypot(g.x-e.cx-g.t*e.nz,g.z-e.cz+g.t*e.nx)>.001)return
  for(const h of [.3,1.4,2.6])if(world.roadAt(g.x+g.nx*h,g.z+g.nz*h,3.25,vehicleAccess))return
  const lane=world.roadAt(e.cx+2.4*e.nx,e.cz+2.4*e.nz,6,r=>r.k===21)
  if(record.length>1){
    if(g.inferred||lane?.road.id!==record[1]||laneStamp(lane.road.r)!==record[2])return
    f.mappedGate=true
  }else if(lane||!g.inferred)return
  f.garage=null
  f.gardenFront=true
}

export function gardenEntry(world,m,f,lines){
  const prior=entries.get(m.id)
  const record=prior??unserved.get(m.id)??driveSurvey(m)?.garden??
    closed.get(m.id)??blocked.get(m.id)??planted.get(m.id)
  if(!record||!f.garage||!f.door||prior&&!f.near||f.wing||f.units||f.court||f.shutters||f.service||
    f.approach||hasEntry(m)||bays.has(m.id)||approaches.has(m.id)||garageSides.has(m.id)||
    aprons.has(m.id)||record[0]!==gardenStamp(m,f))return
  if(record===closed.get(m.id))return closedCrossing(world,m,f,record)
  const {front:e,garage:g,door:d}=f
  if((record===blocked.get(m.id)||record===planted.get(m.id))&&(d.observed||g.observed||
    sampledTones(m)||registeredFront(m.r)||widths.has(m.id)||projections.has(m.id)||driveSurvey(m)))return
  if(world.roadAt(e.cx+2.4*e.nx,e.cz+2.4*e.nz,6,a=>a.k===21))return
  if(!prior&&!stillUnserved(world,m,f,record))return
  // Keep the same doorway and pedestrian path, without inventing
  // a vehicle entrance elsewhere on the property.
  if(!prior||record.length===1){
    f.garage=null
    f.gardenFront=true
    return
  }
  const t=record[1]*.001
  const bay={x:e.cx+e.nz*t,z:e.cz-e.nx*t,nx:e.nx,nz:e.nz,t,w:g.w}
  const fit=entryPositions(world,m,lines,e,d,bay,f.period,f.neighbours)
  if(fit.front!==e||!fit.garage||fit.garage.w!==g.w||Math.abs(fit.garage.t-t)>.001||
    !fit.door||Math.abs(fit.door.t-d.t)>.001||Math.abs(fit.door.y-d.y)>.001)return
  f.garage=fit.garage
}
