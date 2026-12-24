// Only inconclusive, generated bays qualify. Leave a subsequently
// mapped drive, measured opening or changed plan in control.
import entries from './architecture-garden-data.js'
import bays from './architecture-driveway-data.js'
import approaches from './architecture-entry-bays.js'
import aprons from './architecture-lane-apron-data.js'
import garageSides from './architecture-garage-data.js'
import {hasEntry} from './architecture-entrances.js'
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'
import {entryPositions} from './architecture-threshold.js'

export function gardenStamp(m,f){
  const {front:e,garage:g,door:d,near:{road}}=f
  let h=structureStamp(m.r)
  for(const v of [m.id,m.r[3],m.r[4],m.r[6],m.r[7],m.r[8],road.id,laneStamp(road.r),
    e.cx*100,e.cz*100,e.nx*1000,e.nz*1000,e.w*100,g.t*1000,g.w*1000,d.t*1000,d.w*1000]){
    h=Math.imul(h^Math.round(v),16777619)
  }
  return h>>>0
}

export function gardenEntry(world,m,f,lines){
  const record=entries.get(m.id)
  if(!record||!f.garage||!f.door||!f.near||f.wing||f.units||f.court||f.shutters||f.service||
    f.approach||hasEntry(m)||bays.has(m.id)||approaches.has(m.id)||garageSides.has(m.id)||
    aprons.has(m.id)||record[0]!==gardenStamp(m,f))return
  const {front:e,garage:g,door:d}=f
  if(world.roadAt(e.cx+2.4*e.nx,e.cz+2.4*e.nz,6,a=>a.k===21))return
  // No hardstand from sill through the fence. Keep the same doorway
  // and pedestrian path, without inventing a different car entrance.
  if(record.length===1){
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
