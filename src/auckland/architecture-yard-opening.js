// Rectangular garden sheds and single garages. Check the original
// opening and plan again before changing a purely inferred shutter.
import doors from './architecture-yard-doors.js'
import approaches from './architecture-entry-bays.js'
import drives from './architecture-driveway-data.js'
import aprons from './architecture-lane-apron-data.js'
import {hasEntry} from './architecture-entrances.js'
import {serviceRole} from './architecture-service-plan.js'
import {entryPositions} from './architecture-threshold.js'
import {structureStamp,laneStamp} from './architecture-plan-stamp.js'
import {vehicleAccess} from './streetscape-verge.js'
import {trunkInPath} from './vegetation-measured.js'

export function yardStamp(m,f){
  const e=f.front,g=f.garage,road=f.near?.road
  let h=structureStamp(m.r)
  for(const v of [m.id,m.r[3],m.r[4],m.r[6],m.r[7],m.r[8],
    road?.id||0,road?laneStamp(road.r):0,e.cx*100,e.cz*100,e.nx*1000,e.nz*1000,
    g.t*1000,g.w*1000,g.y*100]){
    h=Math.imul(h^Math.round(v),16777619)
  }
  return h>>>0
}

// A vehicle cannot approach even at an offset along the old door.
// A tree or a fence is insufficient evidence of another building.
export function obstructed(world,id,g){
  const {x,z,nx,nz,w}=g
  const shift=Math.max(0,w*.5-1.01)
  for(const u of [-shift,0,shift]){
    let clear=true
    for(let d=1.42;d<=3.42;d+=.39){
      if(world.blocked(x+d*nx+u*nz,z+d*nz-u*nx,.69,p=>p.id!==id)){
        clear=false
        break
      }
    }
    if(clear)return false
  }
  return true
}

const lane=(world,g)=>world.roadAt(g.x+g.nx*1.73,g.z+g.nz*1.73,4.93,vehicleAccess,true)
export function yardOpening(world,m,f,lines){
  const record=doors.get(m.id)
  if(!record||m.id<=0||m.r[6]!==9||m.r[9]||m.r[10]?.length||m.r[11]?.length||m.r[13]?.length||
    f.period!=='shed'||!f.garage||f.service||f.door||f.shutters||f.wing||
    f.approach||hasEntry(m)||serviceRole(m.id)||approaches.has(m.id)||aprons.has(m.id)||
    drives.has(m.id)||yardStamp(m,f)!==record[0]||lane(world,f.garage))return
  const [,index,way,stamp]=record
  if(index<0){
    if(index===-2&&!obstructed(world,m.id,f.garage))return
    const {service}=entryPositions(world,m,lines,f.front,null,null,'shed',null)
    if(!service||world.blocked(service.x+1.14*service.nx,service.z+1.14*service.nz,.41))return
    f.service=service
    f.garage=null
    return
  }
  const e=lines[index]
  if(!e||e===f.front||e.w<2.78||e.w>4.07)return
  const bay={x:e.cx,z:e.cz,nx:e.nx,nz:e.nz,t:0,w:Math.min(4.9,e.w-.45)}
  const {garage:g}=entryPositions(world,m,lines,e,null,bay,'shed',null)
  if(!g||g.w<2.28||Math.abs(g.t)>.35)return
  const road=lane(world,g)?.road
  if(road?.id!==way||road&&laneStamp(road.r)!==stamp)return
  // The shoulder checks cover the first four metres of private
  // hardstanding. Do not extend an interior pad to the public kerb.
  const {x:ax,z:az,nx,nz}=g
  const half=g.w*.5+.065,bx=ax+nx*3.86,bz=az+nz*3.86
  if(trunkInPath(ax,az,bx,bz,half,world))return
  for(let d=.45;d<=3.9;d+=.64){
    if(world.blocked(ax+nx*d,az+nz*d,half,p=>p.id!==m.id))return
  }
  f.front=e
  f.garage=g
  f.approach={ax,az,bx,bz,half,drive:true,driveTone:1,fullPaving:true,joined:true,slot:true,courtHouse:m.id}
}
