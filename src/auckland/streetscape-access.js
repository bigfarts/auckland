import {spencer} from './architecture-spencer-plan.js'
import {sentinel} from './architecture-takapuna-plan.js'
import {gardens} from './architecture-kowhai-plan.js'
import {officeCourt} from './architecture-landing-bays.js'
import {measuredWalk} from './streetscape-entrance-walks.js'
import {measuredDrives} from './streetscape-multiple-drives.js'
import {measuredLawnLink} from './streetscape-lawn-links.js'
import {slabLinks} from './architecture-slab-links.js'
import {laneLinks} from './architecture-lane-aprons.js'
import {directApron} from './architecture-garage-grade.js'
// Reconcile building entrances and the footway at the road edge. These are
// only the short, inferred connectors. Surveyed vehicle crossings and paths
// are kept as supplied and take priority over new gates and paving.
import {noSidewalk,separateSidewalk} from './streetscape-tags.js'
import {lowerLane} from './terrain-service-ridges.js'
import {streetFootway,walkingPoint} from './streetscape-walkway.js'
import {widthWalk} from './streetscape-widths.js'
import {walkProfile,walkSection} from './streetscape-sections.js'
import {vehicleAccess,usableRoad,vergeDepth,vergeLanes,footwayOffset} from './streetscape-verge.js'
import {sealDistance} from './road-footprint.js'
import {kerbContinuation} from './streetscape-road-fit.js'
import {turningFront} from './streetscape-turns.js'
export {vehicleAccess,usableRoad,vergeDepth,footwaySides,footwayOffset,vergeLanes} from './streetscape-verge.js'
import {edenAccess,edenFronts} from './streetscape-eden.js'
import {albanCourt} from './streetscape-alban.js'
import {displayCourt} from './streetscape-display-court.js'
import {placement} from './architecture-placement.js'
import {lotFront} from './streetscape-lot-lines.js'
import {trunkInPath} from './vegetation-measured.js'
import {crossingObservation,reading} from './streetscape-vehicle-survey.js'
import {backLanes} from './streetscape-back-lanes.js'
import {surveyedYard} from './streetscape-yard-survey.js'
import {storeySurvey} from './architecture-stepped-plan.js'
import {measuredApproach} from './streetscape-measured-approaches.js'
import {measuredPedestrianGate} from './streetscape-foot-gates.js'
import {sharedApproach} from './streetscape-shared-approach.js'
import {gateAccess} from './architecture-entry-gates.js'
import {courtyardPad} from './architecture-courts.js'
import {frontage} from './architecture-front.js'
import {stepPlan} from './architecture-steps.js'
import {survey} from './streetscape-survey.js'
import {garageAccess} from './architecture-access.js'
import {identitySite} from './architecture-identity.js'
import {retailWalk} from './architecture-walk.js'
import {parkingFront} from './architecture-shop-aisle.js'
import {courtApron} from './architecture-shop-rows.js'
import {shedApron} from './coastal-boatshed-plan.js'
import {shopReturns} from './streetscape-shop-gaps.js'
import {passages} from './streetscape-passages.js'
import {schoolBuilding} from './architecture-schools.js'
import {publicShell} from './architecture-public-data.js'
import {attachedCandidate,attachedPlan} from './architecture-attached.js'
import {hasEntry,recordedRow} from './architecture-entrances.js'
import {attachedLinks,lobbyCandidate,lobbyLinks,terraceWalks} from './streetscape-attached.js'
import {fireStationDrives,stationDrive} from './architecture-public-drives.js'
import {domusCut} from './architecture-domus-grounds.js'
import {shopAprons,customerAprons,hallAccess,hallAprons,upperApproach} from './streetscape-hardstand.js'
import {awateaApproach} from './architecture-awatea-plan.js'
import {landingPlan,landingCourt,landingCuts} from './architecture-te-tiki-plan.js'
import {depotCuts,depotCourt} from './architecture-depot-plan.js'
import {mill} from './architecture-mahunga-mill-plan.js'
import {mahunga} from './architecture-mahunga-plan.js'
import {kawana} from './architecture-kawana-plan.js'
import {commercialUse} from './architecture-retail-use.js'
import {serviceRole} from './architecture-service-plan.js'
import {facilityPaths} from './architecture-service-path.js'
import {separateFront} from './architecture-service-use.js'
import {crossesCourt} from './streetscape-courts.js'
import {corners,edges} from './roofs.js'
import {clamp,nearSegment,pathBounds} from './world.js'

const byHouse=new WeakMap()
const byBoundary=new WeakMap()

// Resolve a proposed straight entrance against the actual survey line.
// A small change at the public end keeps access to a skewed house on
// its own side of the boundary. Keep measured/shared drives unchanged.
function gateStation(lot,a,h,t,d,rim){
  if(lot?.outline)for(let i=1;i<lot.outline.length;i++){
    const [l,y]=lot.outline[i-1],[r,v]=lot.outline[i]
    const slope=(v-y)/(r-l)
    const f=(h-y-(a-l)*slope)/(h-d+(t-a)*slope)
    const x=a+(t-a)*f
    if(f>=0&&f<=1&&x>=l&&x<=r)return x
  }
  return a+(t-a)*clamp((h-rim)/(h-d),0,1)
}

function aim(lot,a,h,t,d,rim,half,drive){
  if(!lot||h<rim+.48)return t
  const l=lot.left+half+.159,r=lot.right-half-.159
  if(l>=r)return t
  const gate=gateStation(lot,a,h,t,d,rim)
  if(gate>=l&&gate<=r)return t
  const target=clamp(gate,l,r)
  for(let i=1;i<lot.outline.length;i++){
    const [left,low]=lot.outline[i-1],[right,high]=lot.outline[i]
    if(target<left||target>right)continue
    const y=low+(high-low)*(target-left)/(right-left)
    if(h<y+.51)return t
    const end=a+(target-a)*(h-d)/(h-y)
    const adjust=drive?Math.min(2.184,(h-d)*.258):Math.min(3.38,(h-d)*.674)
    if(Math.abs(end-a)<adjust)return end
  }
  return t
}

// Measure long door approaches to the actual public walk where the
// opposite edge of the berm is no longer represented by a guessed path.
// A narrower verified carriageway must not move the pedestrian threshold.
// Driveways still need to reach the street itself.
function pairedReach(road,nx,nz,path){
  const sign=nx*road.tz-nz*road.tx>0?1:-1
  return path&&widthWalk(sign*road.id)&&separateSidewalk(road.id,sign)?Math.min(path,1.7):0
}

function connector(world,m,edge,opening,drive){
  const {x:ax,z:az,w}=opening
  const {road,x,z,tx,tz,nx,nz,rim,path}=edge
  const tangent=(ax-x)*tx+(az-z)*tz
  const depth=(ax-x)*nx+(az-z)*nz
  if(depth<.92||Math.abs(tangent)>14.5)return
  if(depth>26&&(drive||depth>26+pairedReach(road,nx,nz,path)))return
  const court=edge.f.court
  const half=drive?edge.f.shutters?w*.5+.142:court?.half||clamp(w*.5+.22,1.42,2.48):.548
  const facing=-opening.nx*nx-opening.nz*nz
  if(facing<(drive?.706:.33))return
  const skew=clamp((opening.nx*tx+opening.nz*tz)*depth,-1.1,1.1)
  const d=drive?-.68:edge.shared?-.214:path||.137
  const to=court&&(drive||!court.half)?court.station:tangent+skew
  const t=aim(edge.lot,tangent,depth,to,d,rim,half,drive)
  let bx=x+tx*t+nx*d,bz=z+tz*t+nz*d
  // A bend can put the real kerb behind its tangent at the gate.
  // Extend the existing line to the bare kerb without moving the
  // gate or aiming a foot link across a different carriageway.
  if(!drive&&!edge.shared&&!path&&noSidewalk(road.id,nx*road.tz-nz*road.tx>0?1:-1)){
    const gap=sealDistance(world,bx,bz,2)
    if(gap>.267&&gap<1.28){
      const len=Math.hypot(bx-ax,bz-az)
      const ex=(bx-ax)/len,ez=(bz-az)/len
      let lo=0,hi=gap+.358
      const clear=t=>sealDistance(world,bx+ex*t,bz+ez*t,2)
      if(len>.77&&clear(hi)<=.137){
        for(let i=0;i<9;i++){
          const m=(lo+hi)*.5
          if(clear(m)>.137)lo=m
          else hi=m
        }
        bx+=ex*hi
        bz+=ez*hi
      }
    }
  }
  // The chosen road chord can end several metres before the gate on
  // a tight bend. Meet the retained walk on the following chord, not
  // the virtual continuation of the old verge behind the actual path.
  if(path&&!drive&&!edge.shared&&widthWalk((nx*road.tz-nz*road.tx>0?1:-1)*road.id)){
    const along=(x-road.ax)*road.tx+(z-road.az)*road.tz
    const gate=along+t
    if(along<0||along>road.len||gate<0||gate>road.len){
      const near=world.roadAt(bx,bz,3.76,r=>streetFootway(r)&&Math.abs(r.tx*tx+r.tz*tz)>.864,true)
      if(near){
        const p=near.road
        const point=walkingPoint(world,near.x,near.z,p.tx,p.tz,p.half)||near
        const X=point.x,Z=point.z,dx=X-bx,dz=Z-bz
        const gap=Math.hypot(dx,dz),run=Math.hypot(bx-ax,bz-az)
        if(gap>.717&&gap<3.06&&Math.abs(dx*tx+dz*tz)<1.34&&
            (bx-ax)*dx+(bz-az)*dz>run*gap*.865&&
            sealDistance(world,X,Z,2)>.28&&
            Math.abs(world.terrain(X,Z)-world.terrain(bx,bz))<.31*gap+.188&&
            !trunkInPath(bx,bz,X,Z,half+.08,world)){
          bx=X
          bz=Z
        }
      }
    }
  }
  let joined=false
  // Where the garage already opens onto a drive, only fill the gap
  // between its door and that drive. Never infer a second apron.
  const hit=world.roadAt(ax-nx*1.4,az-nz*1.4,3.1,vehicleAccess,true)
  if(hit&&hit.road.id!==road.id){
    if(hit.d<1.38)return
    if(drive&&(ax-hit.x)*nx+(az-hit.z)*nz>.61){
      bx=hit.x
      bz=hit.z
      joined=true
    }
  }
  const length=Math.hypot(bx-ax,bz-az)
  if(length<.772||!joined&&depth-d<.82)return
  const steps=Math.max(2,Math.ceil(length/2))
  for(let i=1;i<=steps;i++){
    const u=i/steps
    const a=ax+(bx-ax)*u,b=az+(bz-az)*u
    if(world.blocked(a,b,Math.min(.94,half*.815),p=>p!==m))return
  }
  if(!joined){
    const side=world.roadAt(bx,bz,.6,a=>usableRoad(a)&&a.name!==road.name)
    if(side&&side.d<side.road.half+.38)return
    if(drive&&world.roadAt(bx,bz,2.26,edge.lane?r=>vehicleAccess(r)&&r.id!==road.id:vehicleAccess,true))return
  }
  return {ax,az,bx,bz,half,drive,joined,t:gateStation(edge.lot,tangent,depth,t,d,rim)}
}

// A door or garage just beyond a narrow service lane can project
// past the median, straight up a measured bank. Where that upper road
// has no walk, test the lower lane itself. Leave actual gates, shared
// driveways, and access on the upper level alone.
function bankEntrance(world,q,p){
  const {road,nx,nz}=q
  if(!p||p.joined||q.observed||q.shared||q.lot||q.path||!(road.flags&768))return
  const sign=nx*road.tz-nz*road.tx>0?1:-1
  const part=walkSection(road,sign,footwayOffset(road,sign))
  if(!part)return
  const t=(p.bx-road.ax)*road.tx+(p.bz-road.az)*road.tz
  const cut=part.cuts.find(c=>c.lane&&t>=c.lo&&t<=c.hi)
  if(!cut)return
  const h=world.terrain(p.ax,p.az)
  if(world.terrain(p.bx,p.bz)-h<1.5)return
  const hit=world.roadAt(p.ax,p.az,Math.min(q.depth,11),r=>r.id===cut.lane&&vehicleAccess(r),true)
  if(!hit||hit.d<1.1||(p.ax-hit.x)*nx+(p.az-hit.z)*nz<1)return
  const {x,z}=hit
  if(trunkInPath(p.ax,p.az,x,z,p.half+.03,world))return
  const n=Math.ceil(hit.d/.75)
  for(let i=1;i<=n;i++){
    const a=p.ax+(x-p.ax)*i/n,b=p.az+(z-p.az)*i/n
    if(Math.abs(world.terrain(a,b)-h)>.24+.1*hit.d*i/n||
      world.blocked(a,b,p.half,m=>m.id!==q.m.id))return
  }
  p.bx=x
  p.bz=z
  return true
}

// An oblique frontage can move the last porch tread more than a metre
// away from the line drawn from the wall to the gate. Connect the public
// path to the actual foot of the stair. Keep the tread footprint clear
// when the run reaches into the same plane as the boundary fence.
function porchAccess(world,q){
  const {m,f,foot:p,nx,nz,tx,tz,x,z,rim,lot}=q
  if(!p||p.joined||q.observed||!(q.road.flags&128))return
  const s=q.unit?q.unit.steps:stepPlan(world,m,f)
  if(!s)return
  const {e,turn,count,run}=s
  const a=turn?s.originX+turn*count*run:s.x
  const v=turn?s.originZ:s.depth+count*run
  const ax=e.cx+e.nz*a+e.nx*v,az=e.cz-e.nx*a+e.nz*v
  const depth=(ax-x)*nx+(az-z)*nz
  const tangent=(ax-x)*tx+(az-z)*tz
  const d=(p.bx-x)*nx+(p.bz-z)*nz
  const t=(p.bx-x)*tx+(p.bz-z)*tz
  const y=s.base+s.y-s.rise*count
  const offset=nearSegment(ax,az,p.ax,p.az,p.bx,p.bz)
  q.entry={x:ax,z:az,y,depth,width:s.width,turn:turn||0}
  if(s.court){
    // The flat bays turn across the wall before joining the footway.
    // Follow the outside edge of the last riser to the paved opening.
    const u=s.court.runout
    p.ax=e.cx+e.nz*u
    p.az=e.cz-e.nx*u
    const span=((p.bx-p.ax)*nx+(p.bz-p.az)*nz)/(e.nx*nx+e.nz*nz)
    p.bx=p.ax+e.nx*span
    p.bz=p.az+e.nz*span
    p.half=turn?.57:s.width*.5
    return
  }
  if(depth>=rim+.534&&offset<.119**2&&!turn)return
  const beginX=turn?e.cx+e.nz*s.originX+e.nx*v:p.ax
  const beginZ=turn?e.cz-e.nx*s.originX+e.nz*v:p.az
  const cover={ax:beginX,az:beginZ,bx:ax,bz:az,drive:false,
    half:Math.max(p.half,s.width*.5+.046),joined:true,porch:true,entryPath:p}
  q.paths.push(cover)
  if(depth<d+.212)return
  if(lot&&(tangent<lot.left-p.half||tangent>lot.right+p.half)){
    // An L-shaped lot can have a gate narrower than the house. Turn
    // just inside that gate rather than cutting across the adjoining lot.
    const height=(p.ax-x)*nx+(p.az-z)*nz
    if(height<=rim+.47||depth<=rim+.214)return
    const f=clamp((rim+.466-d)/(height-d),0,1)
    const bx=p.bx+(p.ax-p.bx)*f,bz=p.bz+(p.az-p.bz)*f
    if(!world.blocked((ax+bx)*.5,(az+bz)*.5,.544,a=>a.id!==m.id))
      q.paths.push({ax,az,bx,bz,half:p.half,drive:false,joined:true,porch:true,entryPath:p})
    return
  }
  const n=Math.ceil(Math.hypot(ax-p.bx,az-p.bz)/1.74)
  for(let i=0;i<n;i++){
    const u=ax+(p.bx-ax)*i/n,w=az+(p.bz-az)*i/n
    if(world.blocked(u,w,.432,a=>a.id!==m.id))return
  }
  p.ax=ax;p.az=az
  p.t=gateStation(lot,tangent,depth,t,d,rim)
}

// A measured street tree can stand directly in the line from an
// inferred entrance to the kerb. Keep the house end on its threshold
// and try the smallest lateral change within the surveyed lot first.
function avoidStem(world,q,p){
  if(!p||p.joined||p.side||!trunkInPath(p.ax,p.az,p.bx,p.bz,p.half,world))return
  const {m,nx,nz,tx,tz,x,z,rim,lot}=q
  const start=!p.drive&&q.entry&&!q.entry.turn?q.entry:null
  const ax=start?.x??p.ax,az=start?.z??p.az
  const a=(ax-x)*tx+(az-z)*tz,h=(ax-x)*nx+(az-z)*nz
  const t=(p.bx-x)*tx+(p.bz-z)*tz,d=(p.bx-x)*nx+(p.bz-z)*nz
  if(h<d+.71)return
  const reach=p.drive?Math.min(2.18,(h-d)*.311):Math.min(3.38,(h-d)*.608)
  // A double garage can have a narrower crossing than the shutter.
  const widths=p.half>1.85?[p.half,1.786,1.521]:[p.half]
  for(const half of widths)for(let j=1;j<=64;j++){
    const end=t+Math.ceil(j*.5)*(j%2?.116:-.116)
    if(Math.abs(end-a)>reach)continue
    const gate=gateStation(lot,a,h,end,d,rim)
    if(lot&&(gate<lot.left+half+.117||gate>lot.right-half-.117))continue
    const bx=x+tx*end+nx*d,bz=z+tz*end+nz*d
    if(trunkInPath(ax,az,bx,bz,half+.029,world))continue
    if(p.drive&&world.roadAt(bx,bz,2.26,q.lane?r=>vehicleAccess(r)&&r.id!==q.road.id:vehicleAccess,true))continue
    const side=world.roadAt(bx,bz,.6,r=>usableRoad(r)&&r.name!==q.road.name)
    if(side&&side.d<side.road.half+.38)continue
    const n=Math.ceil(Math.hypot(bx-ax,bz-az)/1.47)
    let clear=true
    for(let i=1;i<=n&&clear;i++){
      const u=ax+(bx-ax)*i/n,v=az+(bz-az)*i/n
      clear=!world.blocked(u,v,Math.min(1.147,half*.968),r=>r.id!==m.id)
    }
    if(!clear)continue
    Object.assign(p,{ax,az,bx,bz,half,t:gate})
    return
  }
}

// A garage and the adjacent front door often share one concrete landing.
// Fill just the thin unplantable gap between parallel runs. The apron
// follows the measured door alignment instead of a building-sized box.
function garageLanding(world,drive,p){
  if(!drive||!p||drive.side||!drive.unit&&(drive.joined||p.joined))return
  const {ax,az,bx,bz,half}=drive,len=Math.hypot(bx-ax,bz-az)
  const tx=(bx-ax)/len,tz=(bz-az)/len
  const a=(p.ax-ax)*tx+(p.az-az)*tz,c=(p.bx-ax)*tx+(p.bz-az)*tz
  const dot=(c-a)/Math.hypot(p.bx-p.ax,p.bz-p.az)
  if(dot<.916)return
  const x=(p.ax-ax)*tz-(p.az-az)*tx,z=(p.bx-ax)*tz-(p.bz-az)*tx
  if(x*z<=0)return
  const sign=Math.sign(x)
  const gap=t=>sign*(x+(z-x)*(t-a)/(c-a))-half-p.half/dot
  let l=Math.max(0,a),r=Math.min(len,c)
  const start=gap(l),end=gap(r),limit=.436
  if(Math.max(start,end)<0||Math.min(start,end)>limit||r-l<.345)return
  const at=t=>l+(r-l)*(t-start)/(end-start)
  if(start>limit)l=at(limit)
  if(end>limit)r=at(limit)
  if(r-l<.365)return
  const u=sign*(half+Math.max(0,gap(l),gap(r))*.5)
  if(trunkInPath(ax+tz*u+tx*l,az-tx*u+tz*l,ax+tz*u+tx*r,az-tx*u+tz*r,.207,world))return
  drive.landing={sign,l:l-.064,r:r+.064,a:Math.max(0,gap(l))+.073,c:Math.max(0,gap(r))+.073}
}

// A broad mineral strip crosses the property line, independently of the
// estimated openings. Use its station only within the same straight title.
// Mapped and shared access, turning heads and ambiguous strips stay as-is.
export function surveyedApron(world,q,short=false){
  const {m,lot,x,z,tx,tz,nx,nz}=q,p=lot?.guide
  if(!p?.apron||m.r[6]!==1||q.unit||q.shared||q.lane||q.observed||
    q.road.k<5||q.road.speed>60||p.join||p.height)return
  const gap=p.frontHint>>>8
  let u=(p.apron&127)*.25
  if(gap){
    const lo=(gap&255)*.125,hi=(gap>>>8)*.125
    if(hi-lo<2.48||Math.abs(u-(lo+hi)*.5)>.83)return
    u=(lo+hi)*.5
  }
  if(u<1.24||u>p.length-1.24)return
  const X=p.ax+p.tx*u,Z=p.az+p.tz*u
  const t=(X-x)*tx+(Z-z)*tz,d=(X-x)*nx+(Z-z)*nz
  if(d<1.22||d>q.depth-1.19||t<lot.left+1.206||t>lot.right-1.206||
    world.roadAt(X,Z,3.72,vehicleAccess,true))return
  const reach=(p.apron>>>(p.tx*nz-p.tz*nx>0?8:16))&255
  // Do not continue an inferred run through sustained grass on the
  // house side. A small margin allows for a parked car or a hedge.
  if(!short&&reach&&d+reach*.125+1.27<q.depth+(q.f.garage?0:5.23))return
  if(sharedTitle(world,q,d))return
  return {t,d}
}

function sharedTitle(world,q,d){
  // An undivided title with several dwellings can share a crossing.
  // Keep all existing connections there, including mapped rear units.
  const {m,nx,nz}=q,p=q.lot.guide
  const back=q.depth-d+7
  for(const other of world.houses(p.x+nx*back*.5,p.z+nz*back*.5,17)){
    if(other.id===m.id||other.r[6]!==1&&other.r[6]!==2)continue
    const a=(other.x-p.ax)*p.tx+(other.z-p.az)*p.tz
    const h=(other.x-p.x)*nx+(other.z-p.z)*nz
    if(a>1.114&&a<p.length-1.114&&h>1&&h<back)return true
  }
  return false
}

// The garage end stays exactly on its shutter. Project a straight line
// through the measured gap to the road. Keep the previous landing if
// that would cut across the pedestrian approach or a neighbouring title.
function alignApron(world,q,strip){
  const {x,z,tx,tz,nx,nz,lot,drive:p,foot:f}=q
  if(!strip||!p||p.joined||p.side||p.landing||f?.joined)return
  const {ax,az,half}=p
  const a=(ax-x)*tx+(az-z)*tz,h=(ax-x)*nx+(az-z)*nz
  const d=(p.bx-x)*nx+(p.bz-z)*nz
  if(h<strip.d+1.12||Math.abs(p.t-strip.t)<.28||
    strip.t<lot.left+half+.127||strip.t>lot.right-half-.127)return
  const t=a+(strip.t-a)*(h-d)/(h-strip.d)
  if(Math.abs(t-a)>Math.min(2.16,(h-d)*.294))return
  if(f){
    const u=(f.bx-x)*tx+(f.bz-z)*tz
    if((p.t-f.t)*(strip.t-f.t)<=0||(a-u)*(t-u)<=0||
      Math.min(Math.abs(t-u),Math.abs(strip.t-f.t))<half+.33)return
  }
  const bx=x+tx*t+nx*d,bz=z+tz*t+nz*d
  if(trunkInPath(ax,az,bx,bz,half+.09,world)||world.roadAt(bx,bz,2.26,vehicleAccess,true))return
  const side=world.roadAt(bx,bz,.6,r=>usableRoad(r)&&r.name!==q.road.name)
  if(side&&side.d<side.road.half+.38)return
  const length=Math.hypot(bx-ax,bz-az),steps=Math.ceil(length/1.094)
  const low=world.terrain(ax,az),rise=world.terrain(bx,bz)-low
  if(Math.abs(rise)>length*.241)return
  for(let i=1;i<=steps;i++){
    const u=i/steps,X=ax+(bx-ax)*u,Z=az+(bz-az)*u
    if(world.blocked(X,Z,half+.096,m=>m.id!==q.m.id)||
      Math.abs(world.terrain(X,Z)-low-rise*u)>.523)return
  }
  Object.assign(p,{bx,bz,t:strip.t})
}

// Match direction in the parcel packet. A trace contains the supported
// length in 625 mm units, a tone estimate and a full-width paving bit.
// Do not carry it over to a different path on the same title.
function driveTrace(q,strip){
  if(!strip)return
  const p=q.lot.guide,dot=p.tx*q.nz-p.tz*q.nx
  const u=(p.apron&127)*.25
  if(Math.abs(dot)<.995||Math.abs((p.ax+p.tx*u-q.x)*q.tx+(p.az+p.tz*u-q.z)*q.tz-strip.t)>.245)return
  const inside=p.trace>>>(dot>0?0:8)&255,outside=p.trace>>>(dot>0?8:0)&255
  if((outside&31)*.625+.31<strip.d)return
  return {length:(inside&31)*.625,tone:inside>>5&3,full:!!(inside&128)}
}

// A real hardstand can occupy the front garden even when a side
// driveway cannot reach the rear of the house. Never extend through an
// unmeasured interval to invent a garage, or displace another approach.
function frontPad(world,q,strip,trace){
  const {lot,x,z,tx,tz,nx,nz,road,foot,f,depth}=q
  if(trace.length<5||!foot||foot.joined||f.garage||f.units||q.terraces||!(road.flags&128))return
  const {t,d}=strip
  const half=(lot.guide.apron&128)&&trace.full?1.403:1.238
  const end=Math.min(depth-.707,d+trace.length-.18,d+6.27)
  if(end-d<4.704||t<lot.left+half+.164||t>lot.right-half-.164)return
  const side=(u,v)=>(u-x)*tx+(v-z)*tz-t
  for(const p of [foot,...q.paths]){
    const a=side(p.ax,p.az),b=side(p.bx,p.bz)
    if(a*b<=0||Math.min(Math.abs(a),Math.abs(b))<half+p.half+.155)return
  }
  const u=x+tx*t,v=z+tz*t
  const ax=u+nx*end,az=v+nz*end,bx=u-nx*.58,bz=v-nz*.58
  if(Math.abs(sealDistance(world,u,v,1))>.392||
      world.roadAt(u,v,3.69,r=>vehicleAccess(r)||r.k===17||
        usableRoad(r)&&Math.abs(r.tx*tx+r.tz*tz)<.83)||
      world.roadAt(ax,az,1.72,r=>vehicleAccess(r)||usableRoad(r))||
      trunkInPath(ax,az,bx,bz,half+.126,world))return
  const a=world.terrain(u,v),h=world.terrain(ax,az)
  if(Math.abs(h-a)>.171*end)return
  const count=Math.ceil(end/.587)
  for(let i=1;i<=count;i++){
    const along=end*i/count,X=u+nx*along,Z=v+nz*along
    if(Math.abs(world.terrain(X,Z)-a-(h-a)*i/count)>.346)return
    for(const off of [0,half-.412,.412-half]){
      if(world.blocked(X+tx*off,Z+tz*off,.628))return
    }
  }
  const path={ax,az,bx,bz,half,drive:true,joined:false,t,pad:true}
  if(!blockedCrossing(world,path)&&!crossesCourt(world,path))return path
}

// A pale surface may be interrupted by a mapped fence, utility pole or
// bus stop. Check the full proposed width even if the laser missed it.
export function blockedCrossing(world,path){
  const {ax,az,bx,bz,half}=path
  const end=Math.hypot(ax-bx,az-bz),nx=(ax-bx)/end,nz=(az-bz)/end
  const side=(x,z)=>(x-bx)*nz-(z-bz)*nx
  const cx=(ax+bx)*.5,cz=(az+bz)*.5
  const {points,posts,lines}=survey({cx,cz,region:world,size:end+.58},half+.52)
  const blocked=(p,r)=>nearSegment(p.x,p.z,ax,az,bx,bz)<(half+r)**2
  if(posts.some(p=>blocked(p,.188))||points.some(p=>blocked(p,.318)))return true
  for(const e of lines){
    if(e.k<4||e.k>10)continue
    const l=side(e.ax,e.az),r=side(e.bx,e.bz)
    if(l*r>0&&Math.min(Math.abs(l),Math.abs(r))>half+.11)continue
    const a=(e.ax-bx)*nx+(e.az-bz)*nz,b=(e.bx-bx)*nx+(e.bz-bz)*nz
    if(Math.max(a,b)>0&&Math.min(a,b)<end+.11)return true
  }
  return false
}

function driveSurface(world,q,strip){
  if(q.drive?.joined)return
  if(!strip&&!q.drive)strip=surveyedApron(world,q,true)
  const trace=driveTrace(q,strip)
  if(!trace)return
  const p=q.drive??frontPad(world,q,strip,trace)
  if(!p)return
  q.drive=p
  // For longer drives and angled garages, require the material sample
  // to cover most of the same private run as the estimated entrance.
  const along=(p.ax-q.x)*q.nx+(p.az-q.z)*q.nz-strip.d
  const t=(p.ax-q.x)*q.tx+(p.az-q.z)*q.tz
  if(along<2||trace.length<Math.max(3.75,along*.81)||
      Math.abs(strip.t-p.t)>.39||Math.abs(strip.t-t)>.72)return
  p.driveTone=trace.tone
  if(trace.full)p.fullPaving=true
}

// A frontage and its vehicle crossing can project onto different
// chords at a bend. Extend along the existing drive until the centre
// and both shoulders overlap the actual seal. The door, gate station
// and walking line must stay fixed. Never seek out another road.
function reachKerb(world,q){
  const {road:r,drive:p}=q
  if(!p||p.joined||p.observed||q.observed||q.shared||q.unit||q.f.court||!(r.flags&128))return
  const {ax,az,bx,bz,half}=p
  const at=(bx-r.ax)*r.tx+(bz-r.az)*r.tz
  if(at>half+.36&&at<r.len-half-.36){
    // A signed footway may follow a narrower stretch of the same road.
    // Check its surveyed seal even away from a bend. An empty profile
    // can indicate a gap or a separately mapped path. Leave it intact.
    const side=q.nx*r.tz-q.nz*r.tx>0?1:-1
    if(!walkProfile(r,side)?.profile?.get(r.vertex)?.length)return
  }
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
  if(len<1.09)return
  const tx=dx/len,tz=dz/len
  let x=bx,z=bz,run=0
  for(let i=0;i<6;i++){
    const centre=sealDistance(world,x,z,4)
    const gap=Math.max(centre+.17,sealDistance(world,x+tz*half,z-tx*half,4),
      sealDistance(world,x-tz*half,z+tx*half,4))
    if(gap<.06){
      // Keep the outer corners on the same carriageway. At a tight
      // hairpin a straight extension can point towards a second lane.
      if(!run||centre< -2.08||len+run>26.96)return
      const near=world.roadAt(x,z,.45,usableRoad)
      if(!near||near.road.id!==r.id&&(!r.name||r.name!==near.road.name)||
         Math.abs(tx*near.road.tz-tz*near.road.tx)<.657||
         world.roadAt(x,z,2.26,vehicleAccess,true)||
         Math.abs(world.terrain(x,z)-world.terrain(bx,bz))>.27*run+.16||
         world.blocked((bx+x)*.5,(bz+z)*.5,Math.hypot(half,run*.5))||
         trunkInPath(bx,bz,x,z,half+.068,world))return
      p.bx=x
      p.bz=z
      return
    }
    run+=gap+.076
    if(run>3.68)return
    x=bx+tx*run
    z=bz+tz*run
  }
}

// A second pass over the 60 cm imagery and the 1 m height difference
// measures the ramp on the street side. No edits to mapped approaches,
// attached units, surveyed gates, or the door and threshold locations.
// Return null only for a synthetic side drive over confirmed lawn.
export function observedDrive(world,q,code){
  const {m,road,lot,drive:p,foot,f,x,z,tx,tz,nx,nz}=q
  const guide=lot?.guide
  if(m.r[6]!==1||q.observed||q.lane||q.shared||q.unit||q.terraces||f.court||f.shutters||
      f.units||p?.joined||p?.observed||p?.pad||foot?.joined||guide?.apron||guide?.trace||
      !(road.flags&128)||road.k<5||road.speed>60)return
  const {kind,tone,t,length}=reading(code)
  const gap=guide?.frontHint>>>8
  if(kind==='grass'){
    if(p?.side&&!gap&&!f.garage&&!f.wing?.garage)return null
    return
  }
  if(kind==='pave'){
    // The private strip has uninterrupted paving. Tone zero keeps
    // its existing finish where the colour evidence is ambiguous.
    if(p?.side&&!p.fullPaving&&!p.driveTone&&!p.grassCentre)
      return {...p,fullPaving:true,driveTone:tone}
    return
  }
  if(kind==='tone'){
    if(p&&tone&&!p.driveTone)return {...p,fullPaving:true,driveTone:tone}
    return
  }
  if(!guide||guide.height||guide.join||!foot)return
  // Keep a garage end on the shutter. Side drives and pads run normal
  // to the street. In each case intersect the sloping title chord.
  let gate=t
  if(kind==='align'){
    if(!p||p.side||p.landing||!f.garage&&!f.wing?.garage)return
    const start=(p.ax-x)*tx+(p.az-z)*tz,h=(p.ax-x)*nx+(p.az-z)*nz
    const end=(p.bx-x)*nx+(p.bz-z)*nz
    if(Math.abs(end+.68)>.01)return
    gate=gateStation(lot,start,h,t,end,q.rim)
  }
  const a=(guide.ax-x)*tx+(guide.az-z)*tz
  const u=(gate-a)/(guide.tx*tx+guide.tz*tz)
  const X=guide.ax+guide.tx*u,Z=guide.az+guide.tz*u
  const d=(X-x)*nx+(Z-z)*nz
  if(u<1.2||u>guide.length-1.2||d<1.22||d>q.depth-1.21||sharedTitle(world,q,d)||
      world.roadAt(X,Z,3.72,vehicleAccess,true))return
  if(gap&&(u<(gap&255)*.125+.93||u>(gap>>>8)*.125-.93))return
  let path
  if(kind==='align'){
    path={...p}
    alignApron(world,{...q,drive:path},{t:gate,d})
    if(Math.abs(path.t-gate)>.001)return
    garageLanding(world,path,foot)
  }else if(kind==='pad'||kind==='lane'){
    if(p&&!p.side||f.garage||f.wing?.garage)return
    if(kind==='lane'){
      path=spaceForDrive(world,q,Math.sign(t),t)
      if(path&&Math.abs(path.t-t)>.31)path=undefined
    }
    if(!path)path=frontPad(world,q,{t,d},{length:length+q.rim-d,full:true})
    else for(const walk of [foot,...q.paths]){
      const l=(walk.ax-x)*tx+(walk.az-z)*tz-path.t
      const r=(walk.bx-x)*tx+(walk.bz-z)*tz-path.t
      if(l*r<=0||Math.min(Math.abs(l),Math.abs(r))<path.half+walk.half+.155)return
    }
  }
  if(!path||!path.pad&&(blockedCrossing(world,path)||crossesCourt(world,path))||
      sealDistance(world,path.bx,path.bz,2)>-.094)return
  path.fullPaving=true
  if(tone)path.driveTone=tone
  return path
}

// On older lots without an attached garage, use one side for the drive.
// Keeping the same handedness along the frontage avoids two adjoining
// properties claiming the same narrow strip between houses.
function sideDrive(world,edge,strip){
  const {m,road,f,x,z,tx,tz,nx,nz,depth,rim}=edge
  if(m.r[6]!==1||f.garage||!edge.foot||edge.foot.joined||road.k<5||
      !(road.flags&128)||road.speed>60||depth<rim+1.84||depth>19.33||
      f.front.w<4.72||Math.abs(f.front.nx*tx+f.front.nz*tz)>.32)return
  if(world.roadAt(x+nx*rim,z+nz*rim,5.737,vehicleAccess,true))return
  const sign=nx*tz-nz*tx>0?1:-1
  if(strip){
    const measured=spaceForDrive(world,edge,Math.sign(strip.t),strip.t)
    if(measured)return measured
  }
  if(f.gardenFront)return
  return spaceForDrive(world,edge,sign)||(edge.lot&&spaceForDrive(world,edge,-sign))
}
function spaceForDrive(world,edge,sign,station){
  const {m,f,x,z,tx,tz,nx,nz,depth,lot}=edge
  const path=m.r[1]
  let side=f.front.w*.5
  for(let i=0;i<path.length;i+=2){
    const a=m.s.x+.1*path[i]-x,c=m.s.z+.1*path[i+1]-z
    if(a*nx+c*nz<depth+6.52)side=Math.max(side,sign*(a*tx+c*tz))
  }
  if(side>9.634)return
  const gap=lot?(sign>0?lot.right:-lot.left)-side:4
  const half=Math.min(f.period==='villa'||f.period==='bungalow'?1.293:1.397,(gap-.475)*.5)
  if(half<1.191)return
  let t=sign*(side+half+(lot?.297:.414))
  if(station!==undefined){
    // Remain parallel to the house. Keep room beside the wall and
    // against the title even if only part of the strip is visible.
    const at=clamp(Math.abs(station),side+half+.249,side+gap-half-.18)
    if(Math.abs(Math.abs(station)-at)>.681)return
    t=sign*at
  }
  const u=x+tx*t,v=z+tz*t
  const len=depth+5.23
  const ax=u+len*nx,az=v+len*nz,bx=u-.586*nx,bz=v-.586*nz
  if(trunkInPath(ax,az,bx,bz,half,world))return
  if(world.roadAt(u,v,3.692,r=>vehicleAccess(r)||r.k===17||
    usableRoad(r)&&Math.abs(r.tx*tx+r.tz*tz)<.83))return
  if(world.roadAt(ax,az,1.57,r=>vehicleAccess(r)||usableRoad(r)))return
  const a=world.terrain(u,v),c=world.terrain(ax,az)
  if(Math.abs(a-c)/len>.244)return
  // The one-metre neighbourhood uses the parcel cell index. Two
  // offset probes cover the full width without scanning a whole sheet.
  const count=Math.ceil(len/1.198),offset=half-.651
  for(let i=count;i>0;i--){
    const d=i*len/count,px=u+d*nx,pz=v+d*nz
    if(world.blocked(px+tx*offset,pz+tz*offset,.941)||
       world.blocked(px-tx*offset,pz-tz*offset,.941))return
    if(i%2&&Math.abs(world.terrain(px,pz)-(a+(c-a)*i/count))>.557)return
  }
  return {ax,az,bx,bz,half,drive:true,joined:false,t,side:true}
}

// No inferred residential or parking details on the Orams yard. The
// survey footprints at these locations are dismantled temporary sheds.
const dismantled=new Set([3955093,3955052,3955053,3955074,3955075,
  3955087,3955088,3955089,
  3955033,3955034,3954652,3955030,3954591,3954674,3954592,-766847904,
  -1221674363,3686981,3687315,-931360678,-159264474136])
function plan(b,m){
  const q=frontPlan(b,m)
  if(!q?.paths||q.allPaths||m.r[6]!==1)return q
  const section=storeySurvey(m.r)?.sections
  const pad=section?.lightRoof?.pad
  if(pad){
    // An at-grade surface below an open side roof. Use the same
    // rectangular finish and planting mask as a measured rear patio.
    // It cannot introduce a new entry, driveway or kerb crossing.
    const [a,d,l,r,driveTone]=pad,v=(l+r)*.5
    const [x,z,c,s]=section.base
    q.paths.push({ax:x+c*a-s*v,az:z+s*a+c*v,bx:x+c*d-s*v,bz:z+s*d+c*v,
      half:(r-l)*.5,driveTone,drive:false,joined:true,slot:true,
      enclosed:true,observed:true,fullPaving:true})
  }
  return q
}

function frontPlan(b,m){
  if(m.id===-906971178||m.r[6]===9&&serviceRole(m.id)==='toilets')return
  const split=separateFront(m)
  if(split)return frontageAt(b,split,frontage(Object.create(b),split))
  // The Maungakiekie summit obelisk, museum memorials and Holy Trinity
  // Cathedral's west wing have dedicated courts, despite the house tag.
  if(dismantled.has(m.id)||m.id===3969914||m.id===4014975||m.id===4014979||m.id===-166256927287)return
  if(![1,2,9].includes(m.r[6])||publicShell(m.r)||commercialUse(m.r)||schoolBuilding(m,b.region))return
  if(displayCourt(m.r)||attachedCandidate(m.r)&&attachedPlan(b.region,m))return
  const f=frontage(b,m)
  const yard=surveyedYard(b.region,m,f)
  if(yard)return yard
  if(f?.near&&f.service&&f.front&&m.r[6]===9){
    const use=serviceRole(m.id)
    if(use==='garage'||use==='shed'||use==='greenhouse')return frontageAt(b,m,{...f,door:f.service})
  }
  if(!f?.near||!f.front||!f.door&&!f.garage)return
  if(f.laneWalk){
    // The measured branch ends in a private drive. Reserve the strip
    // without creating a kerb cut, gate or inferred frontage garden.
    const {laneWalk:foot,kerb:{x,z},near:{road}}=f
    const depth=Math.hypot(f.door.x-x,f.door.z-z)
    return {m,f,foot,paths:[foot],road,x,z,tx:road.tx,tz:road.tz,nx:-f.front.nx,nz:-f.front.nz,
      path:0,rim:depth,depth,lane:true,shared:true,observed:true}
  }
  if(!f.units?.length)return frontageAt(b,m,f)
  // Each addressed terrace has its own threshold and nearest road
  // chord. The house still owns a single set of driveway and path masks.
  const rows=[]
  let primary
  for(const unit of f.units){
    const {door,garage,number}=unit
    if(!door)continue
    const front=unit.local.front
    const {cx,cz,nx,nz}=front
    let near=b.region.roadAt(cx,cz,39,r=>usableRoad(r)&&
      (r.id===f.near.road.id||r.name&&r.name===f.near.road.name),true)||f.near
    // Rear units facing a mapped common lane need an entrance onto
    // that lane, not a straight route through the houses in front.
    const gate=b.region.roadAt(cx+nx*4,cz+nz*4,10,
      r=>vehicleAccess(r)&&Math.abs(r.tx*nx+r.tz*nz)<.473,true)
    if(gate){
      const x=gate.x-cx,z=gate.z-cz
      const distance=x*nx+z*nz
      if(distance>gate.road.half+.659&&distance<near.d-near.road.half-1.72&&
        Math.abs(x*nz-z*nx)<.914+.51*distance)near=gate
    }
    const edge=frontageAt(b,m,{...f,door,garage,number,near,front},unit)
    if(!edge)continue
    if(door===f.door)primary=edge
    rows.push(edge)
  }
  primary??=rows[0]
  if(!primary)return
  primary.terraces=rows.filter(q=>q!==primary)
  // Keep ownership of each porch with its own door. Kerb cuts and
  // stair-side clearance use the common list across the entire row.
  const allPaths=rows.flatMap(q=>q.paths)
  for(const q of rows)q.allPaths=allPaths
  return primary
}

// A service lane can run along the private frontage parallel to a
// named arterial. End the path or garage apron on the house side of
// that lane, before the median. A short driveway stub or a crossing
// at the end of the block does not establish an alternative frontage.
function parallelLane(world,front,x,z,nx,nz,depth){
  const {cx,cz,w}=front
  const lower=lowerLane(x,z,nx,nz,depth)
  const lane=world.roadAt(x+nx*depth*.5,z+nz*depth*.5,depth*.5,r=>
    r.k===9&&vehicleAccess(r)&&!r.name&&r.flags&128&&!(r.flags&80)&&(r.len>=10.91||r.id===lower)&&
    Math.abs(r.tx*nx+r.tz*nz)<.193&&Math.abs(r.tx*front.nx+r.tz*front.nz)<.408,true)
  if(!lane)return
  const {road:r}=lane
  const dist=(cx-r.ax)*r.tx+(cz-r.az)*r.tz
  const half=Math.min(3.946,w*.39)
  if(dist<-.18||dist>r.len+.18)return
  if(r.id!==lower&&(dist<half||dist>r.len-half)){
    // A split on the same straight survey way is not an end.
    const path=r.r[7],i=dist<half?r.vertex-4:r.vertex
    if(i<0||i+3>=path.length)return
    const ax=path[i+2]-path[i],az=path[i+3]-path[i+1]
    const length=Math.hypot(ax,az)
    if(length*.05<half||ax*r.tx+az*r.tz<length*.991)return
  }
  const u=r.ax+r.tx*dist,v=r.az+r.tz*dist
  const d=(u-x)*nx+(v-z)*nz
  if(d<r.half+1.196||d>depth-r.half-1.473)return
  const side=(cx-u)*r.tz-(cz-v)*r.tx
  return {x:u,z:v,road:r,t:dist,d:Math.abs(side),side}
}

const doorCuts=new WeakMap()
function frontageAt(b,m,f,unit,lane=false){
  const {front,near:{road}}=f,world=b.region
  const shared=lane||unit&&vehicleAccess(road)
  if(!shared&&!usableRoad(road)||road.flags&80||world.motorways?.ids.has(road.id)||road.speed>80)return
  const {ax,az,half}=road
  let {tx,tz}=road
  const a=(front.cx-ax)*tx+(front.cz-az)*tz
  const side=(front.cx-ax)*tz-(front.cz-az)*tx
  const sign=Math.sign(side)
  let nx=sign*tz,nz=-sign*tx,depth=Math.abs(side)-half
  let x=ax+tx*a+nx*half,z=az+tz*a+nz*half,path
  const past=a< -5.36||a>road.len+5.36
  if(past){
    const near=!unit&&!lane&&kerbContinuation(world,road,front)
    if(near)return frontageAt(b,m,{...f,near},unit)
    const frame=turningFront(road,front)
    if(!frame||Math.abs(sealDistance(world,frame.x,frame.z,1))>.582)return
    ;({tx,tz,nx,nz,depth,x,z,path}=frame)
  }
  if(depth<1.47){
    if(!unit&&!lane&&f.garage&&!past&&depth>-.09){
      const cut=directApron(world,m,f.garage,road)
      if(cut)doorCuts.set(m,cut)
    }
    return
  }
  if(depth>27.7||front.nx*nx+front.nz*nz>-.32)return
  if(depth>26){
    if(shared||past||!f.door||!separateSidewalk(road.id,sign))return
    path=vergeDepth(world,x,z,road,sign)
    if(depth>26+pairedReach(road,nx,nz,path))return
  }
  if(!unit&&!lane&&!past&&road.k<=6&&road.flags&128&&depth>7.08){
    const near=parallelLane(world,front,x,z,nx,nz,depth)
    if(near)return frontageAt(b,m,{...f,near},unit,true)
  }
  path??=shared?0:vergeDepth(world,x,z,road,sign)
  const guess=path?path+1.24:clamp(depth*.287,1.32,4.84)
  const lot=m.r[6]===9||edenFronts.has(m.id)?null:lotFront(world,x,z,tx,tz,nx,nz,path,depth,guess)
  const rim=lot?.d??guess
  const edge={m,f,unit,shared,road,x,z,tx,tz,nx,nz,path,rim,lot,depth,paths:[]}
  // Reconstruct only the old random seed for an unsurveyed boundary.
  // Actual walls, ground, openings and parcel checks stay at the new site.
  const origin=placement(m.r)
  if(origin&&!past&&!unit&&front.seedEdge){
    const u=front.seedEdge
    const offset=(u.cx-ax)*tx+(u.cz-az)*tz
    const span=Math.abs((u.cx-ax)*tz-(u.cz-az)*tx)-half
    const px=ax+tx*offset+nx*half,pz=az+tz*offset+nz*half
    const width=shared?0:vergeDepth(world,px,pz,road,sign)
    const nominal=width?width+1.24:clamp(span*.287,1.32,4.84)
    const station=lotFront(world,px,pz,tx,tz,nx,nz,width,span,nominal)?.d??nominal
    edge.seedPoint={x:px+nx*station,z:pz+nz*station}
  }
  if(unit?.steps?.court?.gate)return gateAccess(edge)
  if(unit?.steps?.veranda?.grass){
    // Preserve a path through the grass without adding a paved strip,
    // driveway or fence. Connect the stair, not the offset doorway.
    const {e,x:t,width}=unit.steps,ax=e.cx+e.nz*t,az=e.cz-e.nx*t
    const along=(ax-x)*tx+(az-z)*tz
    edge.foot={ax,az,bx:x+along*tx,bz:z+along*tz,t:along,half:width*.5,
      maskOnly:true,observed:true,joined:true}
    edge.paths.push(edge.foot)
    edge.yard={walls:[]}
    const box=unit.steps.veranda.box
    if(box){
      const [u,d,body,h]=box
      edge.yard.box=[e.x+e.nz*u+e.nx*d,e.z-e.nx*u+e.nz*d,body,null,null,
        {tx:e.nz,tz:-e.nx,flat:true,slot:unit.steps.base+h}]
    }
    return edge
  }
  if(lane)edge.lane=true
  if(f.door)edge.foot=connector(world,m,edge,f.door,false)
  const bay=f.garage||f.wing?.garage
  if(bay)edge.drive=connector(world,m,edge,bay,true)
  if(f.shutters&&edge.drive&&!edge.drive.joined){
    // One continuous surveyed slab, one kerb cut. Independent paths
    // would generate strips of lawn or parking between adjacent bays.
    Object.assign(edge.drive,{driveTone:f.drive,fullPaving:true})
    edge.paths.push(edge.drive)
    return edge
  }
  // Retain a foot link to a storage shed where no driveway can fit.
  if(f.garage&&!edge.drive&&!edge.foot&&m.r[6]===9&&
     (serviceRole(m.id)==='shed'||serviceRole(m.id)==='greenhouse')&&
     !world.roadAt(f.garage.x,f.garage.z,5,vehicleAccess,true)){
    edge.foot=connector(world,m,edge,f.garage,false)
  }
  edenAccess(edge)
  const lower=bankEntrance(world,edge,edge.foot)
  if(lower&&edge.drive&&bankEntrance(world,edge,edge.drive))edge.drive.joined=true
  porchAccess(world,edge)
  if(lower)edge.foot.joined=true
  const strip=!past&&surveyedApron(world,edge)
  if(f.slab)slabLinks(edge)
  else if(!edge.observed){
    avoidStem(world,edge,edge.foot)
    avoidStem(world,edge,edge.drive)
    sharedApproach(world,edge)
    if(f.court&&edge.drive&&!edge.drive.joined){
      edge.drive.driveTone=f.court.tone
      edge.drive.fullPaving=true
      courtyardPad(edge)
    }else alignApron(world,edge,strip)
    garageLanding(world,edge.drive,edge.foot)
    if(!unit&&!lane&&!past)measuredApproach(world,edge)
  }
  if(!f.court&&!unit&&!lane&&!edge.drive&&!edge.observed&&!past)edge.drive=sideDrive(world,edge,strip)
  if(!f.court&&!past&&!edge.observed&&edge.lot?.guide?.trace)driveSurface(world,edge,strip)
  // Old shed and classroom footprints beside playgrounds must not
  // generate a private garden gate halfway through a playing area.
  if(!edge.observed&&(edge.foot&&crossesCourt(world,edge.foot)||
    edge.drive&&crossesCourt(world,edge.drive)))return
  if(!past&&!unit&&!lane&&!f.court&&!edge.observed&&m.r[6]===1){
    const code=crossingObservation(edge)
    if(code){
      const drive=observedDrive(world,edge,code)
      if(drive!==undefined)edge.drive=drive??undefined
    }
  }
  reachKerb(world,edge)
  if(!past)measuredPedestrianGate(world,edge)
  if(edge.foot)edge.paths.push(edge.foot)
  if(!past&&!unit&&edge.foot&&m.r[6]===1){
    measuredDrives(world,edge,blockedCrossing,gateStation)
    measuredWalk(world,edge,blockedCrossing)
    if(edge.foot.lawnStart)measuredLawnLink(world,edge,blockedCrossing)
  }
  const p=edge.drive
  if(bay?.padFinish&&p&&!p.side&&!p.joined&&!p.observed&&!p.driveTone&&!p.fullPaving&&
     !p.grassCentre&&!edge.observed&&!edge.shared&&!edge.lane&&Math.hypot(p.ax-bay.x,p.az-bay.z)<.045){
    const {opening,light,tracks}=bay.padFinish
    // Use this original line only for repeatable surface variation
    // and the existing planting setback. No old path enters the plan.
    if(opening){
      p.priorPad=connector(world,m,edge,opening,true)
      reachKerb(world,{...edge,drive:p.priorPad})
    }
    p.driveTone=light<0?3:1
    // Match the neutral range of mapped driveways, reserving the
    // upper red channel for joints and road surfaces.
    p.padInk=light<0?0:clamp(Math.round((187-light)*.3),0,22)
    if(tracks)p.grassCentre=tracks.map(v=>v*.01)
  }
  if(p)edge.paths.push(p)
  return edge
}

export function frontagePlan(b,m){
  if(byHouse.has(m))return byHouse.get(m)
  const dx=m.x-m.s.x,dz=m.z-m.s.z
  const x=dx<52?-52:dx>1148?52:0,z=dz<52?-52:dz>1148?52:0
  if(!x&&!z){
    const item=plan(b,m)
    byHouse.set(m,item)
    return item
  }
  // Survey sheets arrive independently. Cache the plan until the set
  // of adjacent sheets used by this address lookup actually changes.
  const a=x&&b.region.at(m.x+x,m.z),c=z&&b.region.at(m.x,m.z+z)
  const d=x&&z&&b.region.at(m.x+x,m.z+z)
  const saved=byBoundary.get(m)
  if(saved&&saved.a===a&&saved.c===c&&saved.d===d)return saved.item
  doorCuts.delete(m)
  const item=plan(b,m)
  byBoundary.set(m,{item,a,c,d})
  return item
}

// A terrace end or deck entrance can be much farther from the centroid
// than a house drive. Index their actual building bounds, not centroids.
const longRows=new WeakMap(),deckPaths=new WeakMap()
function longFronts(s){
  if(!longRows.has(s)){
    const list=[]
    for(let i=0;i<s.b.length;i++){
      const r=s.b[i]
      if(!(r[6]===10&&r[3]>=20||r[0]===4022101||attachedCandidate(r)||lobbyCandidate(r)))continue
      list.push(s.houses?.[i]||{id:r[0],r,s,...pathBounds(r[1],.1,s.x,s.z)})
    }
    longRows.set(s,list)
  }
  return longRows.get(s)
}
const rampRoad=r=>r.k>=3&&r.k<=9&&!(r.flags&6)
function carparkDrives(w,m){
  if(deckPaths.has(m))return deckPaths.get(m)
  const paths=[]
  const walls=edges(corners(m.r[1],m.s))
  const openings=garageAccess(w,m,walls)
  // The podium spans the gap between two surveyed apartment roofs.
  // Match the westWing and returnWing doors in architecture-herbert.
  if(m.id===4022101)for(const [e,t,width] of [[walls[5],-37.897,6.404],[walls[0],walls[0].w*.348,walls[0].w*.304]])
    openings.push({x:e.cx+e.nz*t,z:e.cz-e.nx*t,nx:e.nx,nz:e.nz,w:width})
  for(const {x:ax,z:az,nx,nz,w:width} of openings){
    let half=width*.5+.079
    let reach=0,joined=true
    const other=a=>a.id!==m.id&&!(m.id===4022101&&a.id===4023999)
    for(let d=.658;d<26.44;d+=.526){
      const x=ax+nx*d,z=az+nz*d
      if(w.blocked(x,z,.677,other))break
      if(w.roadAt(x,z,.08,rampRoad)){
        reach=d+.666
        joined=false
        break
      }
      if(d<=2.45||w.roadAt(x,z,.207,vehicleAccess))reach=d
      for(const side of [-1,1])if(w.blocked(x+side*nz*(half-.4),z-side*nx*(half-.4),.351,other))
        half=Math.max(1.42,half-.279)
    }
    if(reach>.736)paths.push({ax,az,bx:ax+nx*reach,bz:az+nz*reach,half,drive:true,joined,deck:true})
  }
  if(m.a>m.s.x+41&&m.c<m.s.x+1159&&m.b>m.s.z+41&&m.d<m.s.z+1159)deckPaths.set(m,paths)
  return paths
}

const privateWalks=new WeakMap()
function rowWalks(b,m){
  if(m.r[6]!==2||!hasEntry(m))return
  const f=frontage(b,m)
  if(!f?.units||f.garage||f.units.some(u=>u.steps.turn))return
  if(privateWalks.has(f))return privateWalks.get(f)
  if(recordedRow(m,f.front)?.length!==f.units.length)return
  const lines=survey({cx:m.x,cz:m.z,size:f.front.w,region:b.region},16).lines
  const paths=terraceWalks(b.region,m,f,lines)
  privateWalks.set(f,paths)
  return paths
}

export function accessPaths(b,padMetres=0){
  const r=.5*b.size+padMetres
  const paths=[]
  for(const p of fireStationDrives(b,padMetres))paths.push(p)
  for(const m of b.region.houses(b.cx,b.cz,r+41)){
    if(m.r[6]===9&&serviceRole(m.id)==='toilets'){
      for(const path of facilityPaths(b.region,m)){
        if(nearSegment(b.cx,b.cz,path.ax,path.az,path.bx,path.bz)<(r*1.415+path.half)**2)paths.push(path)
      }
      continue
    }
    const lot=frontagePlan(b,m)
    // Only the kerb needs this interval. Never paint an extra path
    // through the house or count it as an opening in a garden fence.
    const cut=!lot&&(doorCuts.get(m)||domusCut(m.r))
    if(cut&&Math.abs(cut.ax-b.cx)<r+12&&Math.abs(cut.az-b.cz)<r+12)
      (paths.garageCuts??=[]).push(cut)
    let links=lot?(lot.allPaths||lot.paths):rowWalks(b,m)
    if(!cut&&!lot?.drive&&!lot?.observed&&!lot?.shared&&!lot?.unit&&!lot?.terraces){
      const extra=laneLinks(b,m)
      if(extra)links=links?[...links,...extra]:extra
    }
    if(!links)continue
    for(const path of links){
      const width=path.kerbHalf?Math.max(path.half,path.kerbHalf):path.half
      if(nearSegment(b.cx,b.cz,path.ax,path.az,path.bx,path.bz)<(r*1.415+width)**2)paths.push(path)
    }
  }
  for(const s of b.region.near(b.cx,b.cz,r+172)){
    for(const p of backLanes(b.region,s)){
      if(nearSegment(b.cx,b.cz,p.ax,p.az,p.bx,p.bz)<(r*1.415+p.half)**2)paths.push(p)
    }
    if(s.i===0&&s.j===12)landingCuts(s,b.cx,b.cz,r,paths)
    if(s.i===3&&s.j===8)depotCuts(mahunga,s,b.cx,b.cz,r,paths)
    for(const m of longFronts(s)){
      if(m.a>b.cx+r+31||m.c<b.cx-r-31||m.b>b.cz+r+31||m.d<b.cz-r-31)continue
      const faces=attachedCandidate(m.r)&&attachedPlan(b.region,m)
      let links
      if(faces)links=attachedLinks(b.region,m,faces,garageLanding)
      else if(m.r[6]===10||m.id===4022101)links=carparkDrives(b.region,m)
      else if(lobbyCandidate(m.r))links=lobbyLinks(b.region,m)
      if(!links)continue
      for(const path of links){
        const reach=path.lobby?4.27:path.half
        if(nearSegment(b.cx,b.cz,path.ax,path.az,path.bx,path.bz)<(r*1.415+reach)**2)paths.push(path)
      }
    }
  }
  return paths
}

// Commercial forecourts are drawn once by the paving job. Their marked
// bays and the parked cars use the same deterministic row of stall centres.
const apronCache=new WeakMap()
const commercialRoad=r=>r.k>2&&r.k<=10&&!(r.flags&6)&&r.speed<=70

// An aisle can cut through the last metre of a stall even when its
// centre is well clear. Test each route as a thick segment against the
// full oriented rectangle, including both ends of the painted rules.
function touchesBay(r,x,z,nx,nz){
  const a=(r.ax-x)*nx+(r.az-z)*nz,c=(r.bx-x)*nx+(r.bz-z)*nz
  const u=(r.ax-x)*nz-(r.az-z)*nx,v=(r.bx-x)*nz-(r.bz-z)*nx
  const half=1.348,depth=2.536,d=r.half+.077
  if(Math.min(a,c)>depth+d||Math.max(a,c)<-depth-d||
    Math.min(u,v)>half+d||Math.max(u,v)<-half-d)return false
  return Math.abs(a*v-c*u)<half*Math.abs(c-a)+depth*Math.abs(v-u)+d*Math.hypot(c-a,v-u)
}
function clearBay(region,x,z,nx,nz){
  if(region.roadAt(x,z,4.95,usableRoad)||region.canopy(x,z)>3)return false
  for(const r of region.segments(x,z)){
    if(r.flags&6||nearSegment(x,z,r.ax,r.az,r.bx,r.bz)>(r.half+7.21)**2)continue
    if((r.k>=9&&r.k<=14||r.k===17||r.k===21)&&touchesBay(r,x,z,nx,nz))return false
    if(usableRoad(r)&&r.flags&768)for(const p of vergeLanes(r))
      if(touchesBay(p,x,z,nx,nz))return false
  }
  if(crossesCourt(region,{ax:x-2.49*nx,az:z-2.49*nz,bx:x+2.49*nx,bz:z+2.49*nz,half:1.28}))return false
  // The kerb can flare beyond its centreline at hammerheads and
  // turn lanes. Allow for a painted stall's full half-diagonal.
  if(sealDistance(region,x,z,2.97)<2.91)return false
  for(const v of [-2.183,-1.092,0,1.092,2.183])for(const u of [-.812,.812]){
    if(region.blocked(x+nz*u+nx*v,z-nx*u+nz*v,.848))return false
  }
  const h=(u,d)=>region.terrain(x+nz*u+nx*d,z-nx*u+nz*d)
  return Math.abs(h(0,2)-h(0,-2))<=.445&&Math.abs(h(1,0)-h(-1,0))<=.215
}
function bays(region,m,row){
  const {cx,cz,nx,nz,w,depth}=row
  if(depth<13.56||w<8.22)return []
  const width=2.6,count=Math.floor((w-1.04)/width)
  // The mapped Kāinga Tiaki forecourt has .30 m raised palm beds
  // projecting up to 2.55 m out from the clinic, behind the wheel stops.
  const first=m.id===4012550?5.462:4.77
  let result=[]
  // Shift the whole row as a unit if another setback provides more
  // usable stalls. Maintain a clear aisle between the tails and kerb.
  for(const shift of [0,.414,.858,1.366]){
    const spacing=first+shift
    if(depth-spacing<7.882||result.length===count)break
    const slots=[]
    for(let i=0;i<count;i++){
      const t=(i+.5-count*.5)*width
      const x=cx+nz*t+spacing*nx,z=cz-nx*t+spacing*nz
      if(clearBay(region,x,z,nx,nz))slots.push({x,z,tx:-nx,tz:-nz,width,depth:5,id:m.id,index:i})
    }
    if(slots.length>result.length)result=slots
  }
  return result
}

function loadingPads(region,points){
  const pads=[]
  for(const {cx,cz,nx,nz,w} of edges(points)){
    if(w<3.721||region.blocked(cx+nx*2,cz+nz*2,.215))continue
    const drive=region.roadAt(cx+nx*2,cz+nz*2,13,vehicleAccess)
    const street=region.roadAt(cx,cz,22,commercialRoad)
    const projection=p=>(p.x-cx)*nx+(p.z-cz)*nz
    const near=drive&&projection(drive)>.145?drive:
      street&&projection(street)>street.d*.643?street:null
    if(!near)continue
    const distance=projection(near)
    let depth=near===drive?Math.max(5.537,distance+near.road.half*.548):Math.max(1,distance-near.road.half+.91)
    const y=region.terrain(cx,cz)
    for(let d=2;d<depth;d+=2){
      const x=cx+nx*d,z=cz+nz*d
      if(region.blocked(x,z,.639)||region.canopy(x,z)>4.68||Math.abs(region.terrain(x,z)-y)>.84+d*.127){
        depth=d-1
        break
      }
    }
    if(depth>1.758)pads.push({cx,cz,nx,nz,w,depth,loading:true})
  }
  return pads
}
// A commercial wall can face a narrow service aisle instead of a road.
// Join a short, unobstructed sill to a parallel survey line. Do not
// extend the apron beyond the end of a longer warehouse frontage.
function serviceApron(region,m,e,pads){
  const {x,z,cx,cz,nx,nz,w}=e
  if(w<3.1)return
  const p=region.roadAt(cx,cz,4.43,r=>vehicleAccess(r)&&Math.abs(nx*r.tx+nz*r.tz)<.157)
  if(!p)return
  const {road:r}=p
  const t=(a,b)=>(a-x)*nz-(b-z)*nx
  const n=(a,b)=>(a-x)*nx+(b-z)*nz
  const left=t(r.ax,r.az),right=t(r.bx,r.bz)
  if(Math.max(left,right)<.61||Math.min(left,right)>w-.61)return
  const d=n(p.x,p.z)
  if(d<r.half+.147||Math.abs(d-p.d)>.63)return
  const slope=(nx*r.tx+nz*r.tz)/(nz*r.tx-nx*r.tz)
  const depth=s=>d+(s-t(p.x,p.z))*slope-r.half+.207
  const end=w<19.72?8.3:1.447
  const lo=Math.max(-.331,Math.min(left,right)-end)
  const hi=Math.min(w+.331,Math.max(left,right)+end)
  if(hi-lo<2.12||Math.min(depth(lo),depth(hi))<.14||Math.max(depth(lo),depth(hi))>5.62)return
  const xy=(a,b)=>[x+a*nz+b*nx,z-a*nx+b*nz]
  for(let s=lo+.622;s<hi;s+=1.663){
    const extent=depth(s)
    for(let h=Math.min(.866,extent*.6);h<extent;h+=1.353){
      const [a,c]=xy(s,h)
      if(region.blocked(a,c,.269,t=>t!==m)||region.roadAt(a,c,.17,usableRoad))return
    }
  }
  pads.push({points:[xy(lo,-.056),xy(hi,-.056),xy(hi,depth(hi)),xy(lo,depth(lo))],sealed:true,service:r.id})
}

// At a corner the nearest carriageway can be behind the secondary
// facade. Test the actual footpath chords along each frontage instead.
// Only pave their overlapping length. A second building between the shop
// and the public path ends the connection there, even in a retail zone.
function walkAprons(region,m,e,pads,outer){
  const {x,z,cx,cz,nx,nz,w}=e
  const limit=7.16
  const u=(a,b)=>(a-x)*nz-(b-z)*nx
  const v=(a,b)=>(a-x)*nx+(b-z)*nz
  const xy=(a,b)=>[x+a*nz+b*nx,z-a*nx+b*nz]
  // At a mitred arcade corner extend to the outer eave. The public
  // pavement turns at that corner, not the recessed shop window.
  const lo=outer?clamp(u(outer.x,outer.z),-3.722,0)-.314:-.314
  const hi=outer?clamp(u(outer.u,outer.v),w,w+3.722)+.314:w+.314
  const include=t=>t!==m&&t.r[6]!==11
  for(const r of region.segments(cx,cz,Math.hypot(limit,Math.max(hi-w*.5,w*.5-lo))+.4)){
    if(r.k!==10&&r.k!==12||r.flags&14||(r.flags>>10&3)===2)continue
    if(Math.abs(nx*r.tx+nz*r.tz)>.557)continue
    let a=u(r.ax,r.az),b=u(r.bx,r.bz),d=v(r.ax,r.az),f=v(r.bx,r.bz)
    if(a>b){const o=a,h=d;a=b;d=f;b=o;f=h}
    if(b-a<.152||b<-.12||a>w+.12||Math.min(d,f)>limit||Math.max(d,f)<.18)continue
    const slope=(f-d)/(b-a)
    const projection=t=>d+(t-a)*slope
    let left=Math.max(lo,a-.388),right=Math.min(hi,b+.388)
    if(projection(left)>limit)left=a+(limit-d)/slope
    if(projection(right)>limit)right=a+(limit-d)/slope
    if(projection(left)<.18)left=a+(.18-d)/slope
    if(projection(right)<.18)right=a+(.18-d)/slope
    if(right-left<.362)continue
    const count=Math.ceil((right-left)/2.168)
    let start
    for(let i=0;i<=count;i++){
      const l=left+(right-left)*i/count
      let clear=i<count
      if(clear){
        const t=l+(right-left)*.5/count,depth=projection(t)
        for(let h=Math.min(1.21,depth*.53);h<depth;h+=1.612){
          const [a,c]=xy(t,h)
          if(region.blocked(a,c,.263,include)){clear=false;break}
        }
      }
      if(clear)start??=l
      else if(start!=null){
        pads.push({points:[xy(start,-.127),xy(l,-.127),
          xy(l,projection(l)+.136),xy(start,projection(start)+.136)],footway:r.id,shop:m.id})
        start=undefined
      }
    }
  }
}

// Surveyed outlines include many shop awnings. Use the exact inset
// wall ring so the arcade remains fully paved even at a mitred corner.
function arcadeAprons(walk,points,pads){
  if(!walk.path||walk.path.length!==2*points.length)return
  for(let i=walk.gallery?.first??0;i<points.length;i++){
    const j=(i+1)%points.length
    const [x,z]=points[i],[u,v]=points[j]
    const a=walk.path[i*2],b=walk.path[i*2+1],c=walk.path[j*2],d=walk.path[j*2+1]
    if(Math.abs((a+c-x-u)*(v-z)-(b+d-z-v)*(u-x))<.125)continue
    pads.push({points:[[x,z],[u,v],[c,d],[a,b]]})
  }
}
function apronPlan(region,m){
  if(m.id===3967772)return albanCourt
  const display=displayCourt(m.r)
  if(display)return display
  // The historic Sonoma and University House on Princes have gated
  // garden frontages. Their office/retail tags do not imply a car park.
  if(m.id===3973006||m.id===3973002)return
  // The Container Cafe sits below the car park, against a retaining
  // wall. The mapped waterside approach already reaches the terrace.
  if(m.id===-1091483656)return
  // The public entrance is across grass banks and a low crossing.
  if(m.id===-755813734&&officeCourt(m.s))return
  if(dismantled.has(m.id))return
  if(apronCache.has(m))return apronCache.get(m)
  if(m.s.i===4&&m.s.j===-1){
    const ramp=shedApron(region,m)
    if(ramp){apronCache.set(m,ramp);return ramp}
  }
  const mappedShop=!!commercialUse(m.r)
  const k=mappedShop?4:m.r[6]
  if(m.s.i===0&&m.s.j===-6){
    const site=gardens.unit(m.r)
    if(site)return site.approach
  }
  if(m.s.i===1&&m.s.j===-7){
    const tower=sentinel.unit(m.r)||spencer.unit(m.r)
    if(tower)return tower.approach
  }
  if(k===7)return awateaApproach(m.r)
  if(k===6&&(m.s.i===3&&m.s.j===8||m.s.i===-1&&m.s.j===-5)){
    const site=m.s.i===3?(m.id===4076293?mill:mahunga):kawana
    const unit=site.unit(m.r)
    if(unit){
      const item=depotCourt(site,unit,region,clearBay)
      apronCache.set(m,item)
      return item
    }
  }
  if(k===6&&m.s.i===0&&m.s.j===12){
    const site=landingPlan(m.r)
    if(site){
      const item=landingCourt(region,site,clearBay)
      apronCache.set(m,item)
      return item
    }
  }
  if(k===3&&m.r[10]?.length){
    const upper=upperApproach(region,m)
    if(upper){apronCache.set(m,upper);return upper}
  }
  if(k!==3&&k!==4&&k!==5&&k!==6&&k!==10&&k!==11)return
  // A remnant nursery frame has exposed soil and volunteer growth,
  // with no evidence of the continuous floor of a covered shopfront.
  if(k===11&&identitySite(m.r)?.frame)return
  if(k===3&&attachedCandidate(m.r)&&attachedPlan(region,m))return
  const walk=retailWalk(m,region)
  // The apartment podium at 428 Dominion Road fronts continuous
  // retail paving on Dominion and Herbert, despite its residential tag.
  const retail=walk.lines||k===3&&(region.zone(m.x,m.z)===1||m.id===4023999||m.id===4022101)
  const deck=k===10&&m.r[3]>=20
  const works=!walk.lines&&!mappedShop&&(k===6||(k===4||k===5)&&region.zone(m.x,m.z)===2)
  if(k!==4&&k!==5&&k!==11&&!retail&&!works&&!deck){
    if(k!==3||!hallAccess(m.id))return
    // A retail hall can be coded as a warehouse despite its signed
    // shops. Keep only the measured customer faces in that case.
    const item={pads:[],stalls:[]}
    hallAprons(m.id,edges(corners(m.r[1],m.s)),item.pads)
    apronCache.set(m,item)
    return item
  }
  const points=walk.rim??corners(m.r[1],m.s)
  const pads=[]
  let longest
  const outer=edges(points)
  if(walk.lines)arcadeAprons(walk,points,pads)
  // Where both edges of a canopy have been traced, stay within the
  // observed paving instead of estimating the gap from the road centre.
  if(walk.landings){
    for(const points of walk.landings)pads.push({points})
    const item={pads,stalls:[]}
    apronCache.set(m,item)
    return item
  }
  const shop=!deck&&(mappedShop||!!walk.lines||region.zone(m.x,m.z)===1)
  const court=parkingFront(region,m,walk.lines||outer)
  if(court){
    const {cx,cz,nx,nz,w}=court.e
    pads.push({cx,cz,nx,nz,w,depth:Math.min(3.17,court.depth-.966),shop:true})
  }
  else if(works)pads.push(...loadingPads(region,points))
  else if(k===11||walk.cover)pads.push({points})
  else for(const [index,e] of (walk.lines||outer).entries()){
    if(e.w<1.34)continue
    const {cx,cz,nx,nz,w}=e
    // Along compact parking decks (e.g. Lorne and Kitchener Streets)
    // the footway continues all the way to the grille beside the ramp.
    const p=region.roadAt(cx,cz,deck?7.2:k===4?22:14,commercialRoad)
    if(!p||(p.x-cx)*nx+(p.z-cz)*nz<p.d*.607){
      if(shop||k===4){
        serviceApron(region,m,e,pads)
        walkAprons(region,m,e,pads,walk.lines&&outer[index])
      }
      continue
    }
    // Reeves Road sits beyond a tree-lined grass bank. The surveyed
    // rear wall of this shop has no driveway over that strip.
    // Leave the mapped footpath around the corner intact.
    if(m.id===4039747&&(p.road.id===1270345791||p.road.id===1560056741))continue
    const depth=Math.max(1,p.d-p.road.half+.92)
    const row={cx,cz,nx,nz,w,depth,loading:deck,shop}
    pads.push(row)
    if(mappedShop)walkAprons(region,m,e,pads,walk.lines&&outer[index])
    if(depth>=13.56&&Math.abs(p.road.tx*nx+p.road.tz*nz)<.342&&(!longest||w>longest.w))longest=row
  }
  // Let a measured return override the generic corner apron finish.
  // The public footway and carriageway are still drawn over both.
  if(walk.lines)courtApron(m,outer,pads)
  // Continuous glazed ground floors sometimes span a split between
  // surveyed upper wings. The adjoining asphalt meets under the door.
  const joins=shopReturns.get(m.id)
  if(joins)for(const [x,z,a,b,c,d,f,g,h,i] of joins){
    if(Math.abs(x-m.x)+Math.abs(z-m.z)<.012)
      pads.push({points:[[a,b],[c,d],[f,g],[h,i]],sealed:true})
  }
  // Short service alleys can continue behind a public footway. Apply
  // only to the original surveyed wall and tag separately for rebuilds.
  const lane=passages.get(m.id)
  if(lane&&Math.abs(lane[0]-m.x)+Math.abs(lane[1]-m.z)<.012){
    const start=pads.length
    shopAprons(m.id,pads,lane[2])
    for(let i=start;i<pads.length;i++)pads[i].passage=true
  }
  if(mappedShop)shopAprons(m.id,pads)
  if(k===4||k===5)customerAprons(m.id,pads)
  if(k===3)hallAprons(m.id,walk.lines||outer,pads)
  // Keep public appliance bays clear. The rear of the Wynyard Pavilion
  // is an open dining terrace.
  const item={pads,stalls:longest&&m.id!==3955090&&!stationDrive(m.id)?bays(region,m,longest):[]}
  if(m.a>m.s.x+34&&m.c<m.s.x+1166&&m.b>m.s.z+34&&m.d<m.s.z+1166)apronCache.set(m,item)
  return item
}

export function* forecourts(region,cx,cz,radius){
  for(const m of region.houses(cx,cz,radius+25,true)){
    const plan=apronPlan(region,m)
    if(plan)yield* plan.pads
  }
}
function overlapsBay(p,q){
  const x=p.x-q.x,z=p.z-q.z
  if(x*x+z*z>34)return false
  const c=Math.abs(p.tx*q.tx+p.tz*q.tz),s=Math.abs(p.tx*q.tz-p.tz*q.tx)
  const along=2.53*(1+c)+1.32*s,across=1.32*(1+c)+2.53*s
  return Math.abs(x*p.tx+z*p.tz)<along&&Math.abs(x*p.tz-z*p.tx)<across&&
    Math.abs(x*q.tx+z*q.tz)<along&&Math.abs(x*q.tz-z*q.tx)<across
}
export function* forecourtBays(region,cx,cz,radius){
  const candidates=[]
  for(const m of region.houses(cx,cz,radius+11,true)){
    const plan=apronPlan(region,m)
    if(plan)candidates.push(...plan.stalls)
  }
  for(const p of candidates){
    if(p.x<cx-radius||p.z<cz-radius||p.x>=cx+radius||p.z>=cz+radius)continue
    if(candidates.some(q=>q.id<p.id&&overlapsBay(p,q)))continue
    yield p
  }
}
