import {loadingID,loadingPlan,loadingPass} from './architecture-loading-plan.js'
import {lloydID,isLloyd} from './architecture-lloyd-plan.js'
import {hockeyCentreID,isHockeyCentre,centreApproach} from './architecture-hockey-centre-plan.js'
import {byronEntry} from './architecture-byron-plan.js'
import {kowhaiOpen} from './architecture-kowhai-plan.js'
import {clubOpening,betweenTanks} from './architecture-ostend-plan.js'
import {villageAccess} from './architecture-span-plan.js'
import {ridgeSite,porchPass} from './architecture-ridge-plan.js'
import {bandSite} from './architecture-bandstands-plan.js'
import {underBay} from './architecture-open-bays.js'
import {courtArcade} from './architecture-court-flight.js'
import {recessAt,backOfBay} from './parking-recesses.js'
import {airportArcade} from './airport-walk.js'
import {porticoArcade} from './architecture-public-walk.js'
import {ferryArcade} from './ferry-architecture.js'
import {universityArcade} from './university.js'
import {hallSide,walkSide} from './vegetation-glasshouse-plan.js'
import {pembridgeOpen} from './architecture-pembridge-plan.js'
import {upperAccess} from './architecture-waikohanga-plan.js'
import {officeOpen,officePlate} from './architecture-link-office-plan.js'
import {ficklingID} from './architecture-link-fickling-plan.js'
import {atkinOpen} from './architecture-atkin-plan.js'
import {rotundaID} from './vegetation-rotunda-plan.js'
import {wharfSites,wharfArcade} from './architecture-wharf-plans.js'
import {marketPassage} from './architecture-fish.js'
import {stationPart} from './streetscape-lynn-station.js'
import {stationRoof} from './station-plans.js'
import {marineLane} from './architecture-hamer.js'
import {kioskPavement} from './architecture-karanga.js'
import {reefer} from './architecture-port-service.js'
import {yardClearance} from './architecture-orams.js'
import {underPrinces} from './architecture-princes.js'
import {siloSurvey} from './architecture-silo-plan.js'
import {loaderSite} from './architecture-loader-plan.js'
import {annexSite} from './architecture-annex-plan.js'
import {eastportHost,eastportPass} from './architecture-eastport-plan.js'
import {straddlePass,straddleStation} from './architecture-straddle-plan.js'
import {underCloud} from './architecture-cloud.js'
import {ferryAccess} from './architecture-berths.js'
import {kioskWall,kiosks} from './quay-plaza.js'
import {clamp,within,nearSegment} from './world.js'
import {surveyedAwnings} from './architecture-awning-data.js'
import {commercialUse} from './architecture-retail-use.js'
import {shopSurvey} from './architecture-shop-survey.js'
import {surveyedCourt} from './architecture-shop-rows.js'
import {shopSection} from './architecture-shop-sections.js'
import {hallSites} from './architecture-hall-data.js'
import {edges,corners} from './roofs.js'
import {overhangWalk} from './architecture-overhang.js'
import {glazedWalk} from './architecture-glazed-plan.js'
import {registeredFront} from './architecture-survey-plan.js'

// A planimetric retail outline may include the roof over a public pavement.
// Offset the frontage under that roof, preserving the eave line. A second
// source also supplies some thin connected verandas as separate shop lots.
// Do not put shop walls across those walkways.
// The eastern end of the motorway crossing includes the cantilevers in
// the surveyed outlines. The 1m height raster places these shopfronts at
// the returns behind the awnings, some of them inside a former warehouse.
const inset={
  3922699:{7:3.539},
  3922246:{12:3.963},
  3922259:{17:3.519},
  3922258:{7:3.721},
  3922380:{11:.442,13:1.758}
}
const plans=new WeakMap()
const road=r=>r.k>=3&&r.k<=9&&!(r.flags&6)
const empty={cover:false,lines:null,path:null}

// A wide parking apron can hide an arcade from the ordinary road
// offset test. Require a surveyed through footpath under this eave,
// parallel to both the shop and the back of the corrected parking bay.
function arcadeDepth(world,e){
  const {cx,cz,nx,nz}=e
  const p=recessAt(world,cx,cz,2.5)
  if(!p||p.nx*nx+p.nz*nz>-.973)return
  const dx=cx-p.x,dz=cz-p.z,u=dx*p.tx+dz*p.tz
  if(u<p.left||u>p.right)return
  const margin=dx*p.nx+dz*p.nz-backOfBay(p,u)
  if(margin<.47||margin>2.81)return
  const walk=world.roadAt(cx,cz,2.8,a=>a.k===12&&!(a.flags&6)&&
    Math.abs(a.tx*nx+a.tz*nz)<.18)
  if(!walk||walk.road.len<3.9)return
  const x=cx-walk.x,z=cz-walk.z,d=x*nx+z*nz
  if(d<.184||d>2.19||Math.abs(x*nz-z*nx)>.65)return
  return Math.min(3.63,d+walk.road.half+1.03)
}

function roadRoom(world,e){
  if(e.w<3.96)return null
  const {cx,cz,nx,nz}=e
  const route=world.roadAt(cx+nx*1.61,cz+nz*1.61,13,road)
  if(!route)return null
  const {road:r}=route
  if(Math.abs(nx*r.tz-nz*r.tx)<.918)return null
  const normal=(route.x-cx)*nx+(route.z-cz)*nz
  if(normal<1.894||normal>r.half+3.273)return null
  const along=(route.x-cx)*nz-(route.z-cz)*nx
  if(Math.abs(along)>4.467)return null
  const room=normal-r.half
  if(room< -2.037)return null
  const target=r.k>=8?2.341:3.064
  const depth=clamp(target-room,0,4.226)
  return depth>.249?depth:null
}

function offset(a,c,u,v){
  const determinant=a.nx*c.nz-a.nz*c.nx
  const x=c.x,z=c.z
  if(!u&&!v)return [x,z]
  if(Math.abs(determinant)>.187){
    const dx=(v*a.nz-u*c.nz)/determinant
    const dz=(u*c.nx-v*a.nx)/determinant
    if(Math.hypot(dx,dz)<Math.max(u,v)*1.94)return [x+dx,z+dz]
  }
  return [x-a.nx*u*.5-c.nx*v*.5,z-a.nz*u*.5-c.nz*v*.5]
}
function plan(m,world,front){
  const p=corners(m.r[1],m.s),walls=edges(p)
  if(walls.length<3||walls.length!==p.length)return empty
  const section=shopSection(m.r)
  if(section&&walls.length===4){
    const {edge:i,inset:d}=section
    p[i]=offset(walls[(i+3)%4],walls[i],0,d)
    p[(i+1)%4]=offset(walls[i],walls[(i+1)%4],d,0)
    return {cover:false,lines:edges(p),path:p.flat(),fronts:null}
  }
  const measured=inset[m.id]||hallSites[m.id]?.inset||surveyedCourt(m.r)?.inset
  const survey=inset[m.id]?null:surveyedAwnings[m.id]
  const shop=shopSurvey(m.r)
  // A registered projection replaces the road-width estimate only along
  // its measured face. Keep ordinary office returns on the survey line.
  const inward=walls.map((e,i)=>{
    if(measured)return measured[i]||0
    if(shop)return i===shop.edge?shop.inset:0
    if(front?.inset&&i===front.edge)return front.inset
    if(front?.inset&&m.r[6]!==4)return 0
    const apron=m.r[6]===4&&m.s.recesses&&arcadeDepth(world,e)
    return apron||roadRoom(world,e)||0
  })
  if(survey)for(const [i,depth]of survey){
    if(!walls[i])continue
    inward[i]=Math.max(inward[i],depth*.1)
  }
  if(!inward.some(k=>k))return empty
  let exposed=0,wrapped=0,area=0
  for(let i=0;i<walls.length;i++){
    const e=walls[i]
    area+=e.x*e.v-e.z*e.u
    if(!inward[i])continue
    exposed+=e.w
    const inside=d=>within(m.r[1],e.cx-e.nx*d-m.s.x,e.cz-e.nz*d-m.s.z,.1)
    if(!inside(5.13)){
      const x=e.cx-e.nx*5.33,z=e.cz-e.nz*5.33
      if(world.blocked(x,z,.076,n=>n.id!==m.id&&n.r[6]!==9))wrapped+=e.w
    }
    while(inward[i]>.248&&!inside(inward[i]+.817))inward[i]-=.43
    if(inward[i]<=.248)inward[i]=0
  }
  if(m.id<0&&!m.r[10]?.length&&exposed>8.23&&wrapped>exposed*.677&&Math.abs(area)<exposed*11.78){
    return {cover:true,lines:null,path:null}
  }
  if(!inward.some(k=>k))return empty
  for(let scale=1;scale>.32;scale*=.74){
    const ring=walls.map((e,i)=>{
      const j=(i+walls.length-1)%walls.length
      return offset(walls[j],e,inward[j]*scale,inward[i]*scale)
    })
    const lines=edges(ring)
    if(lines.length!==walls.length)continue
    const invalid=lines.some((e,i)=>e.nx*walls[i].nx+e.nz*walls[i].nz<.44)
    if(invalid)continue
    const fronts=new Map()
    if(survey)for(const [i,,canopy,top,length] of survey){
      const depth=inward[i]*scale
      if(depth<1.055||!lines[i]||lines[i].w<3.179)continue
      fronts.set(lines[i],{depth,canopy:canopy*.1,top:top*.1,length:length*.1})
    }
    return {cover:false,lines,path:ring.flat(),fronts:fronts.size?fronts:null}
  }
  return empty
}

export function retailWalk(m,world){
  if(officePlate(m.id))return empty
  if(plans.has(m))return plans.get(m)
  const covered=glazedWalk(m)
  if(covered){plans.set(m,covered);return covered}
  const arcade=courtArcade(m)
  const front=arcade||registeredFront(m.r)
  if(m.r[6]!==4&&!front?.inset&&m.id!==3968089&&!inset[m.id]&&!surveyedAwnings[m.id]&&!hallSites[m.id]?.inset&&!commercialUse(m.r))return empty
  const fitted=plan(m,world,front)
  if(arcade&&fitted.lines)fitted.arcade=arcade
  plans.set(m,fitted)
  return plans.get(m)
}
export function insideArcade(m,x,z,r,world){
  if(m.id===loadingID&&loadingPlan(m.r))return loadingPass(x,z,r)
  if(m.id===lloydID&&isLloyd(m.r))return true
  if(m.id===hockeyCentreID&&isHockeyCentre(m.r))return centreApproach(x,z,r)
  if(m.id===3920717&&loaderSite.unit(m.r)?.open)return true
  if(m.id===3920703&&straddleStation(m.r))return straddlePass(x,z,r)
  if(m.id===3920719&&eastportHost(m.r)||m.id===-165253605588&&annexSite.unit(m.r)?.through)
    return eastportPass(x,z,r)
  if(m.id===3788511&&byronEntry(m,x,z,r))return true
  if(m.r[6]===7&&(kowhaiOpen(m,x,z,r)||villageAccess(m,x,z,r)||clubOpening(m.r,x,z,r)))return true
  if(m.r[6]===6&&betweenTanks(m.r,x,z,r))return true
  const covered=ridgeSite(m.r)
  if(covered)return porchPass(covered,x,z,r)
  // Hopper columns and braces have their own collisions. The bin is
  // above head height. The common loading house is solid at grade.
  const bin=siloSurvey(m.r)
  if(bin)return !bin.mate&&!bin.grounded
  // Both canopies are included in the original survey. The measured
  // exterior walls are checked against the current level instead.
  if(m.id===ficklingID)return true
  if(pembridgeOpen(m.id,x,z,r))return true
  if(upperAccess(m.id,x,z,r))return true
  if(officeOpen(m.id,x,z,r))return true
  if(atkinOpen(m.id,x,z,r))return true
  // The Silverdale café sits below an upper car park. Its two levels
  // use the terrain's height-aware retaining and passage checks.
  if(m.id===-1091483656)return true
  if(bandSite(m.r)||m.id===rotundaID||hallSide(m.id)||walkSide(m.id))return true
  if(airportArcade(m.id,x,z,r))return true
  if(porticoArcade(m.id,x,z,r)||underBay(m,x,z,r))return true
  if(ferryArcade(m.id,x,z,r))return true
  if(universityArcade(m.id,x,z,r))return true
  if(m.id===4033606||m.id===4033608)return !kioskWall(kiosks[m.id===4033606?0:1],x,z,r)
  if(stationRoof(m.id))return true
  if(m.id>=3955087&&m.id<=3955089)return true
  if(wharfSites[m.id])return wharfArcade(m.id,x,z,r)
  if(m.id===3954700)return marketPassage(x,z,r)
  if(stationPart(m.id)||marineLane(m.id))return true
  if(m.id===-766847904)return kioskPavement(x,z,r)
  if(m.id===3955033||m.id===3955034||m.id===3954591||m.id===3954592||m.id===3955030||m.id===3954652||m.id===3954674)return true
  if(ferryAccess(m.id)||yardClearance(m.id)||reefer(m.id))return true
  if(m.id===4034127)return underCloud(x,z,r)
  if(m.id===4033592)return underPrinces(x,z,r)
  if(overhangWalk(m,x,z,r,world))return true
  const {cover,lines,path}=retailWalk(m,world)
  if(cover)return true
  if(!path||within(path,x,z))return false
  for(const e of lines)if(nearSegment(x,z,e.x,e.z,e.u,e.v)<(r+.168)**2)return false
  return true
}
