// Correct an inferred bay only where a mapped private driveway ends at
// one wall and the surface and aerial surveys agree. Never turn the
// pedestrian entrance round to face the driveway on a return wing.
import {slabEntry} from './architecture-slab-links.js'
import bays from './architecture-driveway-data.js'
import approaches from './architecture-entry-bays.js'
import garageSides from './architecture-garage-data.js'
import {hasEntry} from './architecture-entrances.js'
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'
import {trunkInPath} from './vegetation-measured.js'
import {entryPositions} from './architecture-threshold.js'

function opening(e,t,w){
  return {x:e.cx+t*e.nz,z:e.cz-t*e.nx,nx:e.nx,nz:e.nz,t,w}
}

export function drivewayEntry(world,m,lines,f){
  const prior=bays.get(m.id)
  const record=prior||approaches.get(m.id)
  if(!record){
    if(m.id<0&&!garageSides.has(m.id))slabEntry(world,m,lines,f)
    return
  }
  if(prior&&!f.garage||f.units||f.wing||f.court||f.service||hasEntry(m)||garageSides.has(m.id))return
  if(f.period!=='shed'&&!f.door)return
  // New, wider and moved apertures also require the original inference
  // to match. In particular, don't replace a subsequently surveyed bay.
  if(!prior){
    const g=f.garage
    const old=g?Math.round(g.t*100)*1000+Math.round(g.w*100):0
    if(old!==record[7])return
  }
  const [stamp,way,lane,front,index,station,width]=record
  const walk=prior?.[7]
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
  // A car-width mapped lane only covers part of a broad apron. Retain
  // its centreline and let accessFinish taper the shoulders into it.
  if(!prior&&bay.w>=4){
    const {x:ax,z:az,nx,nz}=bay,half=bay.w*.5+.068
    const bx=ax+nx*4.02,bz=az+nz*4.02
    const end=world.roadAt(bx,bz,1.44,r=>r.id===way&&laneStamp(r.r)===lane,true)
    if(!end||trunkInPath(ax+nx*.32,az+nz*.32,bx,bz,half,world)||
       [1,2,3,4].some(v=>world.blocked(ax+nx*v,az+nz*v,half,p=>p.id!==m.id)))return
    const courtLane={ax,az,bx:ax+2*(end.x-ax),bz:az+2*(end.z-az),half:end.road.half}
    f.approach={ax,az,bx,bz,half,drive:true,driveTone:1,joined:true,slot:true,pad:true,
      courtLane,fullPaving:true,courtHouse:m.id}
  }
  if(secondary){
    f.garage=null
    fit.driveway=way
    f.wing=fit
  }else Object.assign(f,fit)
}
