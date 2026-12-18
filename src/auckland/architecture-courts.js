// Crossing and front wall must belong to the same detached house.
// Retain both wall indices for a narrow garage return. Projecting the
// main entrance onto such a face moves the steps into the shutter.
import registers from './architecture-court-data.js'
import measured from './architecture-court-observations.js'
import garageSides from './architecture-garage-data.js'
import {hasEntry} from './architecture-entrances.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {entryPositions} from './architecture-threshold.js'

function opening(e,t,w){
  return {x:e.cx+e.nz*t,z:e.cz-e.nx*t,nx:e.nx,nz:e.nz,t,w}
}

export function courtyardEntry(region,m,lines,front,near,door,kind,neighbours){
  const record=(m.id>0?measured:registers).get(m.id)
  if(!record||!door||m.r[6]!==1)return
  if(hasEntry(m)||garageSides.has(m.id))return
  const [stamp,road,index,face,walk,other,bay,width,station,half,tone,depth]=record
  if(road!==near?.road.id||lines[index]!==front||stamp!==structureStamp(m.r))return
  const e=lines[face],a=other<0?null:lines[other]
  if(!e||Math.abs(walk)*.01+.79>e.w*.5||other>=0&&!a)return
  if(a&&(Math.abs(bay)*.01+width*.005+.32>a.w*.5||
    region.roadAt(a.cx+a.nx*2.4,a.cz+a.nz*2.4,6,r=>r.k===21)))return
  const preferred=opening(e,walk*.01,door.w)
  const g=a&&opening(a,bay*.01,width*.01)
  const fitted=entryPositions(region,m,lines,e,preferred,a===e?g:null,kind,neighbours)
  // Honour a mapped entrance and retain the normal grade, landing,
  // headroom and party-wall tests. Never move one incompatible part.
  if(fitted.front!==e||!fitted.door||Math.abs(fitted.door.t-preferred.t)>.005)return
  if(a){
    const secondary=a===e?null:entryPositions(region,m,lines,a,null,g,kind,neighbours)
    const actual=secondary?secondary.garage:fitted.garage
    if(!actual||Math.abs(actual.t-g.t)>.005||actual.w!==g.w)return
    if(secondary)fitted.wing=secondary
  }
  fitted.court={station:station*.01,half:half*.01,tone,depth:depth*.01}
  return fitted
}

// The walking strip terminates inside the private slab where the
// survey shows continuous paving from one jamb to the other. Keeping
// this in paths reserves that same area in garden and fence generation.
export function courtyardPad(q){
  const {f,foot,drive,entry}=q
  const {depth,tone}=f.court
  if(!depth||!foot||!drive||drive.joined||foot.joined||entry?.turn)return
  const e=f.front
  const out=(x,z)=>(x-e.cx)*e.nx+(z-e.cz)*e.nz
  const end=out(entry?.x??foot.ax,entry?.z??foot.az)+.53
  if(end>depth-.29)return
  q.paths.push({ax:e.cx,az:e.cz,bx:e.cx+e.nx*depth,bz:e.cz+e.nz*depth,
    half:e.w*.5-.21,drive:true,joined:true,slot:true,pad:true,courtLane:drive,driveTone:tone,fullPaving:true})
  const reach=end-out(foot.ax,foot.az)
  Object.assign(foot,{bx:foot.ax+e.nx*reach,bz:foot.az+e.nz*reach,t:drive.t,joined:true})
}
