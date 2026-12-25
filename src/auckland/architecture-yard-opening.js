// Rectangular garden sheds and single garages. Check the original
// opening and plan again before changing a purely inferred shutter.
import {backLaneBay} from './streetscape-back-lanes.js'
import doors from './architecture-yard-doors.js'
import storage from './architecture-storage-data.js'
import grades from './architecture-yard-grade-data.js'
import widths from './architecture-width-data.js'
import {measuredSides} from './architecture-street-cladding.js'
import {garageLinks} from './architecture-turnout-data.js'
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

// A pair of storage leaves can admit garden tools without the recessed
// roller, masonry jambs or concrete vehicle apron. Test the wider sill
// against both the surveyed terrain and neighbouring walls.
export function storagePair(world,m,door){
  const {x,z,nx,nz}=door
  const w=1.556,base=m.r[2]*.1
  let high=-Infinity,low=Infinity
  for(const u of [-.74,0,.74]){
    const a=x+u*nz,b=z-u*nx
    if(world.blocked(a+.61*nx,b+.61*nz,.358))return
    for(const d of [.082,.233]){
      const i=a+nx*d,j=b+nz*d
      const v=world.terrain(i,j)
      const h=(world.motorways?.cut(i,j,v)??v)-base
      high=Math.max(h,high)
      low=Math.min(h,low)
    }
  }
  if(high-low>.163||m.r[3]*.1-high<1.972||
    trunkInPath(x+.23*nx,z+.23*nz,x+1.08*nx,z+1.08*nz,.836,world))return
  return {...door,w,y:high+.134,paired:true}
}

// Require a broad overlap with the signed lane. A nearby road behind
// a corner or beyond the end of the measured apron is insufficient.
export function laneOverlap(world,g,way,stamp){
  const {x,z,nx,nz,w}=g
  const match=r=>r.id===way&&vehicleAccess(r)&&laneStamp(r.r)===stamp
  const half=Math.min(w*.5-.03,1.06)
  for(const d of [3.86,3.56,3.26,2.96,2.66]){
    if([-half,0,half].every(t=>world.roadAt(x+d*nx+t*nz,z+d*nz-t*nx,-.035,match)))return true
  }
  return false
}

// This estimate is valid only while the original approach is
// obstructed or on the surveyed grade. Preserve any later private
// lane or recorded garage, including those on the other three walls.
function unavailable(world,m,g,lines,record){
  if(widths.has(m.id)||lines.length!==4||m.r[7]!==1)return false
  for(const e of lines){
    if(world.roadAt(e.cx+1.73*e.nx,e.cz+1.73*e.nz,4.93,vehicleAccess,true))return false
  }
  const {x,z,nx,nz,w}=g
  if(world.roadAt(x+nx*2.15,z+nz*2.15,2.37,r=>r.k>=3&&r.k<=9&&!(r.flags&6)))return false
  const [,,owner,stamp]=record
  if(owner){
    for(const n of world.houses(x+nx*2.4,z+nz*2.4,4.5,true)){
      if(n.id!==owner)continue
      return n.r[6]===1&&n.r[3]>=25&&!n.r[9]&&!n.r[10]?.length&&!n.r[11]?.length&&
        structureStamp(n.r)===stamp&&obstructed(world,m.id,g)
    }
    return false
  }
  if(Math.abs(stamp)!==1)return false
  const offset=Math.max(0,w*.5-1),y=m.r[2]*.1+g.y-.105
  for(let j=-3;j<=3;j++){
    const u=offset*j/3,a=x+nx*4.1+nz*u,c=z+nz*4.1-nx*u
    const h=world.terrain(a,c)
    if((y-(world.motorways?.cut(a,c,h)??h))*stamp<.88)return false
  }
  return true
}

const lane=(world,g)=>world.roadAt(g.x+g.nx*1.73,g.z+g.nz*1.73,4.93,vehicleAccess,true)
export function yardOpening(world,m,f,lines){
  const previous=doors.get(m.id)
  const prior=previous??storage.get(m.id)
  const record=prior??grades.get(m.id)
  const apron=!record&&backLaneBay(world,m)
  if(!record&&!apron)return
  if(m.id<=0||m.r[6]!==9||m.r[9]||m.r[10]?.length||m.r[11]?.length||m.r[13]?.length||
    f.period!=='shed'||!f.garage||f.service||f.door||f.shutters||f.wing||
    f.approach||hasEntry(m)||serviceRole(m.id)||approaches.has(m.id)||aprons.has(m.id)||
    drives.has(m.id)||(record&&yardStamp(m,f)!==record[0])||lane(world,f.garage))return
  if(!previous&&(measuredSides(m)||garageLinks.has(m.id)))return
  if(apron){
    // The open end of an unmapped lane can be on a different wall
    // from the public street. Keep an inferred bay size and fit its
    // threshold against the actual slope on the receiving wall.
    const {ax,az,bx,bz,half}=apron
    const length=Math.hypot(bx-ax,bz-az)
    const e=lines.find(e=>Math.hypot(e.cx-ax,e.cz-az)<.08&&
      e.nx*(bx-ax)+e.nz*(bz-az)>length*.998)
    if(!e||e===f.front||widths.has(m.id)||f.garage.observed)return
    const w=Math.min(f.garage.w,half*2-.1,e.w-.45)
    const bay={x:e.cx,z:e.cz,nx:e.nx,nz:e.nz,t:0,w}
    const {garage:g}=entryPositions(world,m,lines,e,null,bay,'shed',null)
    if(!g||g.w<2.28||Math.abs(g.t)>.1)return
    f.front=e
    f.garage=g
    return
  }
  if(!prior&&!unavailable(world,m,f.garage,lines,record))return
  const [,index,way,stamp]=record
  if(index<0){
    if(index===-2&&!obstructed(world,m.id,f.garage))return
    const alternative=!prior&&!way
    const front=alternative?lines[record[4]]:f.front
    if(!front||alternative&&front===f.front)return
    const {service}=entryPositions(world,m,lines,front,null,null,'shed',null)
    if(!service||alternative&&Math.abs(service.t)>.04||
      world.blocked(service.x+1.14*service.nx,service.z+1.14*service.nz,.41))return
    if(index===-3){
      const pair=storagePair(world,m,service)
      if(!pair||Math.abs(pair.t)+pair.w*.5+.23>front.w*.5)return
      f.service=pair
    }else f.service=service
    f.front=front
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
  if(!previous&&!laneOverlap(world,g,way,stamp))return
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
