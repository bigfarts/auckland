// A surveyed stem between a kerb and an explicit sidewalk is often
// inside a second sidewalk inferred from the road's side flags. Keep
// the measured root if a full through route exists behind the tree.
// This exception only covers the redundant road-side strip.
import {vergeLanes,sidePath,footwayOffset} from './streetscape-verge.js'
import {surveyedPortion} from './streetscape-sections.js'
import {sealDistance} from './road-footprint.js'
import {touchesFurniture} from './vegetation-furniture.js'
import {nearSegment} from './world.js'

// A low, broad tree on a sealed shop forecourt can look like a hedge
// in the metre canopy grid. Require an explicit stem and leaf type in
// the same survey cell before raising it clear of the pedestrian route.
function forecourtWell(site,t){
  const sheet=site.world.at(t.x,t.z)
  if(!sheet)return
  for(const [k,u,v,,leaf] of sheet.p){
    if(k!==11||leaf!=='broadleaved'||Math.floor(u/10)!==Math.floor(t.x-sheet.x)||
       Math.floor(v/10)!==Math.floor(t.z-sheet.z))continue
    const x=sheet.x+u*.1,z=sheet.z+v*.1
    for(const p of site.forecourtPads()){
      if(!p.shop||p.loading||p.depth>12.1)continue
      const a=x-p.cx,c=z-p.cz,d=a*p.nx+c*p.nz
      if(d<2.51||d>p.depth-.863||Math.abs(a*p.nz-c*p.nx)>p.w*.5-.87)continue
      if(!site.clear(x,z,.827,1.067)||!site.vacant(x,z,.371)||touchesFurniture(site,x,z,.777))continue
      return {x,z,beside:true,well:{shop:true,yaw:Math.atan2(p.nx,p.nz)}}
    }
  }
}

export function surveyedWell(site,t,street,stem,available=false){
  if(!t.tagged||t.inferred||t.vault!==undefined||stem>.347)return
  if(!t.kind&&!t.form&&!t.grove&&t.h>=3.27&&t.h<4.27){
    const well=forecourtWell(site,t)
    if(well)return well
  }
  if(!street)return
  const {world}=site,r=street.road
  // On a surveyed section where the duplicate strip has already been
  // removed, keep the decimetre trunk position instead of snapping it
  // back to the centre of the one-metre canopy cell.
  const side=street.side<0?-1:1,gap=footwayOffset(r,side)
  const along=(street.x-r.ax)*r.tx+(street.z-r.az)*r.tz
  const removed=surveyedPortion(r,side,along,gap)
  if(!removed&&(available||!vergeLanes(r).length))return
  const sheet=world.at(t.x,t.z)
  if(!sheet)return
  for(const [k,u,v] of sheet.p){
    if(k!==11||Math.floor(u/10)!==Math.floor(t.x-sheet.x)||Math.floor(v/10)!==Math.floor(t.z-sheet.z))continue
    const x=sheet.x+u*.1,z=sheet.z+v*.1
    const inStrip=removed?Math.abs(side*((x-r.ax)*r.tz-(z-r.az)*r.tx)-r.half-gap)<.845:
      vergeLanes(r).some(l=>nearSegment(x,z,l.ax,l.az,l.bx,l.bz)<l.half*l.half)
    if(!inStrip||sealDistance(world,x,z)<.724)continue
    const walk=world.roadAt(x,z,2.673,p=>sidePath(p)&&Math.abs(p.tx*r.tx+p.tz*r.tz)>.912,true)
    if(!walk||walk.d-walk.road.half<.526)continue
    const nx=(walk.x-x)/walk.d,nz=(walk.z-z)/walk.d
    if((x-street.x)*nx+(z-street.z)*nz<r.half+.417)continue
    const margin=stem+.169
    if(!site.clearOfPaths(x,z,margin,removed?null:r.id)||!site.clearOfWalls(x,z,.681)||
       !site.vacant(x,z,stem)||touchesFurniture(site,x,z,.627))continue
    return {x,z,beside:true,well:{id:r.id,yaw:Math.atan2(-r.tz,r.tx)}}
  }
}
