// Keep private links separate from garden frontage. Only a measured
// approach to a public street can request a kerb crossing.
import {frontage} from './architecture-front.js'
import {structureStamp,laneStamp} from './architecture-plan-stamp.js'
import {vehicleAccess,usableRoad} from './streetscape-verge.js'
import {trunkInPath} from './vegetation-measured.js'
import {garageLinks} from './architecture-turnout-data.js'
import drives from './architecture-long-drives.js'
import {garageToStreet,garageToLane,yardTurnout} from './architecture-turnouts.js'
import yardDoors from './architecture-yard-doors.js'
import storage from './architecture-storage-data.js'
import approaches from './architecture-entry-bays.js'
import aprons from './architecture-lane-apron-data.js'

export function laneLinks(b,m,record=aprons.get(m.id)){
  if(!record){
    const street=m.r[6]===9&&drives.get(m.id)
    if(street)return garageToStreet(b.region,m,frontage(b,m),street)
    const lane=m.r[6]===9&&garageLinks.get(m.id)
    if(lane)return garageToLane(b.region,m,frontage(b,m),lane)
    const yard=m.r[6]===9&&(yardDoors.get(m.id)??storage.get(m.id))
    if(!approaches.has(m.id)&&!(yard?.[1]>=0))return
    const pad=frontage(b,m)?.approach
    if(pad)return (yard&&yardTurnout(b.region,m.id,pad,yard[0]))||[pad]
    return
  }
  const [stamp,service,source,face,...runs]=record
  if(stamp!==structureStamp(m.r))return
  const f=frontage(b,m),road=f?.near?.road
  if(!road||road.id!==service||laneStamp(road.r)!==source||(!vehicleAccess(road)&&!usableRoad(road))||
    f.units||f.court||f.shutters||f.wing||f.service)return
  const e=f.front
  if(face!==Math.round((e.cx-m.s.x)*20)*65536+Math.round((e.cz-m.s.z)*20))return
  const world=b.region,{nx,nz}=e
  const paths=[]
  for(const [kind,id,digest,t,r,d,tone] of runs){
    const centre=t*.01,half=r*.01
    const drive=!!(kind&1),walk=!!(kind&2)
    if(drive&&(!f.garage||Math.abs(f.garage.t-centre)+f.garage.w*.5>half+.01))continue
    if(!walk&&f.door&&Math.abs(f.door.t-centre)<half+.615)continue
    if(walk&&(!f.door||Math.abs(f.door.t-centre)>.01+Math.max(0,half-.49)))continue
    const ax=e.cx+nz*centre,az=e.cz-nx*centre
    const bx=ax+nx*d*.01,bz=az+nz*d*.01
    // A private drive may run between a house and its nominal lane.
    // Both shoulders must meet the same measured way.
    const reach=u=>world.roadAt(bx+nz*u,bz-nx*u,.01,a=>a.id===id&&vehicleAccess(a))
    const lane=reach(0)
    if(!lane||laneStamp(lane.road.r)!==digest||!reach(half)||!reach(-half))continue
    if(trunkInPath(ax,az,bx,bz,half,world))continue
    // The placement survey tests the entire width. Recheck the centre
    // against nearby buildings in case a different sheet was revised.
    const steps=Math.ceil(d/125)
    let clear=true
    for(let j=1;j<=steps;j++){
      const v=j/steps
      if(world.blocked(ax+(bx-ax)*v,az+(bz-az)*v,.31,p=>p.id!==m.id)){clear=false;break}
    }
    if(!clear)continue
    paths.push({ax,az,bx,bz,half,drive,driveTone:tone,fullPaving:true,joined:true,slot:true,
      courtHouse:m.id,wheel:drive?f.garage.t-centre:0})
  }
  return paths.length?paths:undefined
}
