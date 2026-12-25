// Only fit onto an unclaimed wall or revise a guessed opening. Measured
// entrances and direct access to a mapped lane take precedence.
import {measuredSides} from './architecture-street-cladding.js'
import {hasEntry} from './architecture-entrances.js'
import {entryPositions} from './architecture-threshold.js'
import {vehicleAccess} from './streetscape-verge.js'
import {gardenStamp} from './architecture-garden-entry.js'
import {yardStamp} from './architecture-yard-opening.js'
import approaches from './architecture-entry-bays.js'
import drives from './architecture-driveway-data.js'
import sides from './architecture-garage-data.js'
import aprons from './architecture-lane-apron-data.js'
import gardens from './architecture-garden-data.js'
import yardDoors from './architecture-yard-doors.js'
import storage from './architecture-storage-data.js'
import {garageLinks} from './architecture-turnout-data.js'
import widths from './architecture-width-data.js'
import projections from './architecture-projected-data.js'
import unserved from './architecture-unserved-data.js'
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'
import {dripRecord} from './architecture-dripline.js'

export function projectionStamp(m,f){
  const {door:d,front:e,near:{road}}=f
  let stamp=structureStamp(m.r)
  for(const v of [m.id,m.r[3],m.r[4],m.r[7],m.r[8],road.id,laneStamp(road.r),
    e.cx*100,e.cz*100,e.nx*1000,e.nz*1000,e.w*100,d.t*1000,d.w*1000,d.y*100]){
    stamp=Math.imul(stamp^Math.round(v),16777619)
  }
  return stamp>>>0
}

function vacantPad(world,m,f,lines,row){
  const {door:d}=f,e=lines[row[1]]
  if(!d||!e||d.observed||m.r[6]!==1||f.cottage||f.pavilion||f.gardenFront||
     widths.has(m.id)||unserved.has(m.id)||dripRecord(m)||row[0]!==projectionStamp(m,f))return
  const t=row[2]*.01,w=row[3]*.01,{cx,cz,nx,nz}=e
  const bay={x:cx+nz*t,z:cz-nx*t,nx,nz,t,w}
  const main=e===f.front
  if(Math.abs(t)+w*.5+.246>e.w*.5||main&&Math.abs(t-d.t)<w*.5+1.21||
     world.roadAt(bay.x+nx*3,bay.z+nz*3,5.32,vehicleAccess,true))return
  const fit=entryPositions(world,m,lines,e,main?d:null,bay,f.period,f.neighbours)
  const p=fit.garage
  if(fit.front!==e||!p||p.w!==w||Math.abs(p.t-t)>.001||m.r[3]*.1-p.y<2.04||
     main&&(!fit.door||Math.abs(fit.door.t-d.t)>.001||Math.abs(fit.door.y-d.y)>.001))return
  p.padFinish={light:row[4]}
  if(main)f.garage=p
  else{
    // Keep the main wall and the pedestrian entrance in their own
    // frame. Both near tiers need the open reveal on the return.
    fit.driveway=f.near.road.id
    f.wing=fit
  }
}

export function padOpening(world,m,f,lines){
  const row=(f.garage?widths:projections).get(m.id)
  if(!row)return
  const {garage:g,front:e,door:d}=f
  if(!e||!f.near||g?.service||m.id<=0||m.r[9]||m.r[10]?.length||m.r[11]?.length||
     f.units||f.service||f.shutters||f.wing||f.court||f.approach||f.slab||
     measuredSides(m)||hasEntry(m)||drives.has(m.id)||approaches.has(m.id)||
     aprons.has(m.id)||sides.has(m.id)||gardens.has(m.id)||yardDoors.has(m.id)||
     storage.has(m.id)||garageLinks.has(m.id))return
  if(!g)return vacantPad(world,m,f,lines,row)
  if(m.r[6]===9){
    if(f.period!=='shed'||d||row[0]!==yardStamp(m,f))return
  }else if(m.r[6]!==1||!d||!g.inferred||row[0]!==gardenStamp(m,f))return
  const t=row[1]*.01,w=row[2]*.01,{cx,cz,nx,nz}=e
  const bay={x:cx+nz*t,z:cz-nx*t,nx,nz,t,w}
  if(Math.abs(t)+w*.5+.235>e.w*.5||
     world.roadAt(bay.x+nx*3,bay.z+nz*3,5.2,vehicleAccess))return
  const fit=entryPositions(world,m,lines,e,d,bay,f.period,f.neighbours)
  const p=fit.garage
  if(fit.front!==e||!p||p.w!==w||Math.abs(p.t-t)>.001||Math.abs(p.y-g.y)>.218||
     (d&&(!fit.door||Math.abs(fit.door.t-d.t)>.001||Math.abs(fit.door.y-d.y)>.001)))return
  // Keep the old sill as the seed and planting reference. Fitting
  // the opening to a narrower slab is no evidence for a new hedge.
  if(row[3])p.padFinish={opening:g,light:row[3],tracks:row.length>4?row.slice(4):null}
  f.garage=p
}
