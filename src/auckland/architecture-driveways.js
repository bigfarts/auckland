// Correct an inferred bay only where a mapped private driveway ends at
// one wall and the surface and aerial surveys agree. Never turn the
// pedestrian entrance round to face the driveway on a return wing.
import bays from './architecture-driveway-data.js'
import garageSides from './architecture-garage-data.js'
import {hasEntry} from './architecture-entrances.js'
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'
import {entryPositions} from './architecture-threshold.js'

function opening(e,t,w){
  return {x:e.cx+t*e.nz,z:e.cz-t*e.nx,nx:e.nx,nz:e.nz,t,w}
}

export function drivewayEntry(world,m,lines,f){
  const record=bays.get(m.id)
  if(!record||!f.garage||f.units||f.wing||f.court||f.service||hasEntry(m)||garageSides.has(m.id))return
  if(f.period!=='shed'&&!f.door)return
  const [stamp,way,lane,front,index,station,width,walk]=record
  if(walk!=null&&!f.door)return
  const e=lines[index]
  if(!e||f.front!==lines[front]||stamp!==structureStamp(m.r))return
  const bay=opening(e,station*.01,width*.01)
  if(Math.abs(bay.t)+bay.w*.5+.22>e.w*.5)return
  if(!world.roadAt(bay.x,bay.z,1.81,r=>r.id===way&&laneStamp(r.r)===lane,true))return

  const secondary=f.period!=='shed'&&e!==f.front
  const door=secondary?null:walk==null?f.door:opening(e,walk*.01,f.door.w)
  const fit=entryPositions(world,m,lines,e,door,bay,f.period,f.neighbours)
  // Grade, headroom and party-wall checks may reject or move part of
  // a proposal. Apply the fit atomically or retain the whole old layout.
  if(fit.front!==e||!fit.garage||fit.garage.w!==bay.w||Math.abs(fit.garage.t-bay.t)>.005)return
  if(door&&(!fit.door||Math.abs(fit.door.t-door.t)>.005))return
  if(secondary){
    f.garage=null
    fit.driveway=way
    f.wing=fit
  }else Object.assign(f,fit)
}
