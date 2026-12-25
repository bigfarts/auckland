// Only revise a guessed opening on its existing wall. Measured
// doors and direct access to a mapped lane take precedence.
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

export function padOpening(world,m,f,lines){
  const row=widths.get(m.id)
  if(!row)return
  const {garage:g,front:e,door:d}=f
  if(!g||!e||!f.near||g.service||m.id<=0||m.r[9]||m.r[10]?.length||m.r[11]?.length||
     f.units||f.service||f.shutters||f.wing||f.court||f.approach||f.slab||
     measuredSides(m)||hasEntry(m)||drives.has(m.id)||approaches.has(m.id)||
     aprons.has(m.id)||sides.has(m.id)||gardens.has(m.id)||yardDoors.has(m.id)||
     storage.has(m.id)||garageLinks.has(m.id))return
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
