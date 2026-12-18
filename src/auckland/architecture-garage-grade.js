import {bridgeClearances} from './archive.js'
import {stationRoof} from './station-plans.js'
import {sharedPavement} from './streetscape-lorne.js'
import {vehicleAccess} from './streetscape-verge.js'
import {sealDistance} from './road-footprint.js'
import {privateAisle} from './freight-parking.js'

// A garage may open almost directly onto a lane. Stop the concrete
// inside the public kerb, including rounded and skewed road edges. Keep
// private driveway surfaces up to the door. Projection cannot run farther
// than the nearest seal, less half the sample interval between posts.
const street=r=>r.k>=3&&r.k<=9&&!(r.flags&6)
export function apronReach(world,at,nx,nz,half){
  const full=1.093,margin=half+full+.44
  // Shared squares keep their continuous, independently fitted paving.
  if(sharedPavement(at.x,at.z)&&sharedPavement(at.x+nx*full,at.z+nz*full))return 0
  if(!world.roadAt(at.x,at.z,margin,street))return full
  const n=Math.ceil(2*half/.207),pad=half/n+.017
  let reach=full
  for(let i=0;i<=n&&reach>0;i++){
    const t=half*(2*i/n-1),x=at.x+nz*t,z=at.z-nx*t
    const p=world.roadAt(x,z,full+.427,street)
    if(!p||p.road.k===9&&(vehicleAccess(p.road)||privateAisle(p.road.id)))continue
    const distance=Math.min(p.d-p.road.half,sealDistance(world,x,z,full+pad))
    reach=Math.min(reach,distance-pad)
  }
  return Math.max(0,reach)
}

// With no room for a separate drive, fit one kerb crossing to the
// physical door. Require a facing lane and a continuous edge across
// the opening, without a median, driveway junction or grade change.
export function directApron(world,m,g,road){
  // Replacement station shells and suspended buildings never use
  // the residential slab. Check elevated decks at the actual join
  // as well as the street's own bridge and tunnel flags.
  if(stationRoof(m.id)||bridgeClearances.has(m.id))return
  if(g.service||g.w<1.9||!Number.isFinite(g.y)||sharedPavement(g.x,g.z))return
  const {x,z,nx,nz}=g,half=(g.w+.121)*.5
  const p=world.roadAt(x,z,1.89,street)
  if(!p||p.road.id!==road.id||(p.x-x)*nx+(p.z-z)*nz<p.d*.88)return
  const gap=t=>sealDistance(world,x+nz*t,z-nx*t,2.5)
  const a=gap(-half),d=gap(0),c=gap(half)
  if(d<0||d>1.51||Math.min(a,c)<-.048||Math.abs(a-c)>.64||Math.abs(a+c-2*d)>.21)return
  // A small bend is fine, abrupt changes at a junction are not.
  for(const sign of [-1,1]){
    const h=gap(sign*half*.5),edge=sign<0?a:c
    if(h<-.048||Math.abs(2*h-edge-d)>.147||Math.max(Math.abs(h-edge),Math.abs(h-d))>half*.174)return
  }
  const bx=x+nx*(d+.19),bz=z+nz*(d+.19)
  if(sealDistance(world,bx,bz,.2)>-.08)return
  const bed=world.terrain(bx,bz)
  if(world.bridges?.at?.(bx,bz,bed,null,half))return
  const rise=m.r[2]*.1+g.y-bed
  if(rise<0||rise>.434)return
  if(world.blocked(x+nx*d*.5,z+nz*d*.5,half-.147,q=>q.id!==m.id))return
  const toe=apronReach(world,g,nx,nz,half)
  return {ax:x-nx*.13,az:z-nz*.13,bx,bz,half,id:m.id,door:{x:x+nx*toe,z:z+nz*toe,nx,nz}}
}
