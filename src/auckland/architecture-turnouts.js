// Project a measured private court from its garage into the lane.
// Only the outer run can claim a kerb crossing, and only on the
// recorded road. The original short apron survives a rejected fit.
import {laneStamp} from './architecture-plan-stamp.js'
import {usableRoad,vehicleAccess} from './streetscape-verge.js'
import {sealDistance} from './road-footprint.js'
import {trunkInPath} from './vegetation-measured.js'
import {yardStamp} from './architecture-yard-opening.js'
import turns from './architecture-turnout-data.js'

function crossing(world,p){
  const dx=p.bx-p.ax,dz=p.bz-p.az,d=Math.hypot(dx,dz)
  const tx=dx/d,tz=dz/d
  for(let i=0,t=0;i<16&&t<=d+1.4;i++){
    const x=p.ax+tx*t,z=p.az+tz*t
    const gap=sealDistance(world,x,z,5)
    if(gap>.034){t+=Math.max(.054,gap);continue}
    if(t<2.1||t<d-1.48)return false
    p.bx=x+tx*.64
    p.bz=z+tz*.64
    return sealDistance(world,p.bx,p.bz,1)<-.19
  }
  return false
}

function clear(world,id,p){
  const {ax,az,bx,bz,half}=p
  if(trunkInPath(ax,az,bx,bz,half,world))return false
  const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.82)
  for(let i=0;i<=n;i++){
    const u=i/n
    if(world.blocked(ax+u*(bx-ax),az+u*(bz-az),half-.04,q=>q.id!==id))return false
  }
  return true
}

export function yardTurnout(world,id,pad,mark,record=turns.get(id)){
  if(!record||record[0]!==mark||pad.courtHouse!==id||!pad.joined||!pad.drive)return
  const [,way,stamp,kind,length,...runs]=record
  const {ax:x,az:z}=pad
  const nx=(pad.bx-x)/3.86,nz=(pad.bz-z)/3.86
  if(Math.abs(nx*nx+nz*nz-1)>.001)return
  const point=(u,v)=>[x+.01*(nz*u+nx*v),z+.01*(nz*v-nx*u)]
  const paths=[length>386?{...pad,bx:x+nx*length*.01,bz:z+nz*length*.01}:pad]
  for(const [a,b,c,d,r,driveTone] of runs){
    const [ax,az]=point(a,b),[bx,bz]=point(c,d)
    paths.push({ax,az,bx,bz,half:r*.01,drive:true,driveTone,fullPaving:true,
      joined:true,slot:true,courtHouse:id})
  }
  const last=paths.at(-1)
  const role=kind===1?usableRoad:vehicleAccess
  const gate=world.roadAt(last.bx,last.bz,1.6,r=>r.id===way&&role(r))
  if(!gate||laneStamp(gate.road.r)!==stamp||gate.road.flags&80||gate.road.speed>70)return
  if(kind===1){
    if(!crossing(world,last)||world.roadAt(last.bx,last.bz,.3,usableRoad)?.road.id!==way)return
    last.joined=false
  }else if(gate.d>gate.road.half-.14)return
  for(const p of paths)if(p!==pad&&!clear(world,id,p))return
  return paths
}

// The ordinary frontage planner stops well short of the road at some
// rear lots. A continuous measured hardstand can traverse that setback
// without inventing another garden gate at the garage.
export function garageToStreet(world,m,f,record){
  const road=f?.near?.road,g=f?.garage
  if(!record||!road||!g||m.r[6]!==9||f.period!=='shed'||f.door||f.service||f.wing||f.shutters||f.approach||
     f.court||!usableRoad(road)||road.flags&80||road.speed>60)return
  const [key,way,stamp,length,side,width,light]=record
  if(road.id!==way||laneStamp(road.r)!==stamp||yardStamp(m,f)!==key)return
  const {x:ax,z:az,nx,nz}=g,e=f.front
  if(!e||e.nx!==nx||e.nz!==nz||Math.hypot(ax-e.cx-nz*g.t,az-e.cz+nx*g.t)>.02)return
  const bx=ax+.01*(nx*length-nz*side),bz=az+.01*(nz*length+nx*side)
  const p={ax,az,bx,bz,half:width*.01,drive:true,fullPaving:true,driveTone:1,
    padInk:Math.max(0,Math.round((187-light)*.3)),slot:true,joined:false,courtHouse:m.id}
  if(!crossing(world,p)||world.roadAt(p.bx,p.bz,.3,usableRoad)?.road.id!==way||!clear(world,m.id,p))return
  return [p]
}

// Rear garages can have no public frontage at all. Require the same
// registered opening and full-width contact with its actual private lane.
export function garageToLane(world,m,f,record){
  if(!record||!f?.garage||f.service||f.door||f.approach||f.shutters||f.court||f.wing||
    f.period!=='shed'||m.r[6]!==9||yardStamp(m,f)!==record[0])return
  const [,way,stamp,length]=record
  const {x:ax,z:az,nx,nz,w}=f.garage
  const bx=ax+nx*length*.01,bz=az+nz*length*.01,half=Math.ceil(w*50+8)*.01
  const lane=r=>r.id===way&&vehicleAccess(r)&&laneStamp(r.r)===stamp
  for(const t of [-half,0,half]){
    if(!world.roadAt(bx+t*nz,bz-t*nx,-.02,lane))return
  }
  const p={ax,az,bx,bz,half,drive:true,fullPaving:true,driveTone:1,
    joined:true,slot:true,courtHouse:m.id}
  if(clear(world,m.id,p))return [p]
}
