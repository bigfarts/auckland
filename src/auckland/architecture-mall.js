// A retail block such as Botany Town Centre can span six streaming tiles.
// Its roof and common shell share one owner, while the public doors, signs
// and canopies stream with the section of footpath in front of each shop.
import {bridgeClearances} from './archive.js'
import {clamp} from './world.js'
import {corners,edges} from './roofs.js'
import {arcades,display} from './architecture-arcades.js'
import {profile} from './architecture-elevation.js'
import {surveyedEaves} from './architecture-eaves.js'
import {retailWalk} from './architecture-walk.js'
import {canopyProfile} from './architecture-awning.js'
import {publicShell} from './architecture-public-data.js'
import {landmark} from './architecture-landmarks.js'
import {hallSites} from './architecture-hall-data.js'
import {hallLayout} from './architecture-hall-plan.js'
import {partyPlan} from './architecture-party-plan.js'
import {localHall} from './architecture-hall-front.js'

const shoppingBlocks=new WeakMap()
const large=m=>m.r[6]===4&&m.id!==3831787&&m.id!==4679111&&m.id!==3674234&&Math.max(m.c-m.a,m.d-m.b)>95.6&&!bridgeClearances.has(m.id)
export function firstFloor(a,floors,wall,low){
  const grade=Math.max(...a.units.map(u=>u.grade))-low
  const lobby=a.lobby?.door
  // Reserve real headroom over an apartment threshold moved uphill from
  // a nominal shop bay. Other units retain the previous shopfront pitch.
  const span=(grade+2.62)/Math.max(3.25,wall/floors)
  const store=a.units.reduce((h,u)=>u.label?.k?Math.max(h,u.grade-low+2.497):h,0)
  const need=Math.max(store,lobby?lobby.grade-low+2.41:0)/Math.max(.1,wall/floors)
  return clamp(Math.ceil(Math.max(span,need)),1,floors)
}
export function highStreet(fronts,wall,low,floors){
  let count=1
  if(wall>.2)for(const a of fronts.values()){
    const grade=Math.max(a.lobby?.door?.grade??-Infinity,...a.units.map(unit=>unit.grade))-low
    count=Math.max(count,Math.ceil((grade+2.84)/(wall/floors)))
  }
  return Math.min(floors,count)
}
export function floorCount(p,wall,n){
  const pitch=p.storey||(p.kind===6?5.8:p.residential?3.181:3.563)
  return !p.storey&&n>0&&wall/n>2.52&&wall/n<4.7?n:Math.max(1,Math.round(wall/pitch))
}
function plan(b,m,p){
  if(!p)p=profile(m)
  if(p.special)return null
  const {r}=m
  const walk=retailWalk(m,b.region)
  if(walk.cover)return null
  // The footpath worker can reach a different tile before the building
  // worker. Do not add a second shop wall to a civic facade. Retain true
  // mapped arcades and deep retail setbacks as publicBuilding does.
  if(publicShell(r)&&!walk.fronts&&!landmark(m.x,m.z,m.id)){
    if(!walk.lines)return null
    const shell=edges(corners(r[1],m.s))
    if(!walk.lines.some((e,i)=>Math.hypot(e.cx-shell[i].cx,e.cz-shell[i].cz)>.648))return null
  }
  const low=r[2]*.1,wall=surveyedEaves(m.s,r)[3]*.1
  const floors=floorCount(p,wall,r[7])
  const street=walk.lines||edges(corners(r[1],m.s))
  const surveyed=!r[10]?.length&&!r[11]?.length&&walk.fronts
  const shifted=!surveyed&&walk.lines
  const fronts=arcades(b,m,street,{...p,distributed:true})
  const count=shifted?highStreet(fronts,wall,low,floors):1
  for(const [e,a] of fronts){
    if(e.w<2.6)continue
    const measured=surveyed&&surveyed.get(e)
    if(measured){
      const {start,face,row}=canopyProfile(m,e,p,wall,measured,a)
      Object.assign(a,row,{face,cap:start})
    }else a.cap=wall*(shifted?count:firstFloor(a,floors,wall,low))/floors
    a.distributed=true
  }
  return {street,low,p,fronts,count}
}
export function shoppingBlock(b,m,p){
  if(!large(m))return null
  if(!shoppingBlocks.has(m)){
    // A separately modelled frontage already owns its lower windows.
    // Stream only the remaining tenancies with the ordinary street units.
    const rear=m.id===3919001&&partyPlan(m.r)
    shoppingBlocks.set(m,plan(b,rear?{...m,r:rear}:m,p))
  }
  return shoppingBlocks.get(m)
}
export function localShopfronts(b){
  const farX=b.ox+b.size,farZ=b.oz+b.size
  // The world index stores buildings by centre. Include the opposite
  // side of a sheet boundary for the few especially deep footprints.
  for(const m of b.region.houses(b.cx,b.cz,b.size*.5+113,true)){
    if(m.a>=farX||m.b>=farZ||m.c<b.ox||m.d<b.oz)continue
    if(m.r[6]===3&&hallSites[m.id]){
      const p=profile(m)
      localHall(b,m,p,hallLayout(b,m,p))
      continue
    }
    if(!large(m))continue
    const block=shoppingBlock(b,m)
    if(!block)continue
    const {fronts,low,p}=block
    for(const [e,a] of fronts){
      if(!a.distributed)continue
      for(let k=0;k<a.units.length;k++){
        const u=a.units[k]
        if(!b.covers(u.x,u.z))continue
        b.at(e.cx,low,e.cz,e.yaw,()=>display(b,u,a.cap,low,a.face||p,a,k))
      }
    }
  }
}
