import {clamp} from './world.js'
import {storeySurvey} from './architecture-stepped-plan.js'
import {openingHeight} from './roofs.js'
import {trunkInPath} from './vegetation-measured.js'
import {recoverRoof} from './architecture-recovery.js'
import {schoolBuilding} from './architecture-schools.js'
import {hasEntry,recordedEntry,recordedRow} from './architecture-entrances.js'
import {entryConflicts} from './architecture-opening-clearance.js'
import {cornerEntry} from './architecture-corner-rows.js'
import {serviceRole} from './architecture-service-plan.js'
import {measuredSides,measuredEntry,windowBlocksEntry} from './architecture-street-cladding.js'

// All elevations here are relative to the measured base of the footprint.
// For a split-level house the street can meet either its lower or upper floor.
function site(world,m,e){
  const base=m.r[2]*.1
  return (x,z=.082)=>{
    const u=e.cx+e.nz*x+e.nx*z,v=e.cz-e.nx*x+e.nz*z
    const h=world.terrain(u,v)
    return (world.motorways?.cut(u,v,h)??h)-base
  }
}
function opening(e,t,w){
  return {x:e.cx+t*e.nz,z:e.cz-t*e.nx,nx:e.nx,nz:e.nz,t,w}
}
function threshold(grade,x,reach){
  const a=grade(x),b=grade(x,reach)
  // Allow for the raised verge, a dry sill and the crossfall at both
  // ends of the top tread. The top step need not have the same grade
  // as the foot of the door, particularly on a downhill driveway.
  let y=Math.max(a+.217,b+.208,Math.min(.327,a+.794))
  for(const u of [x-.546,x+.546])y=Math.max(y,grade(u)+.159,grade(u,reach)+.152)
  return y
}
function garageFit(g,front,grade,wall,occupied=null){
  if(!g)return null
  const width=g.w,x=g.t,half=front.w*.5
  const span=width*.5-.025
  const low=grade(x)
  const left=grade(x-span),right=grade(x+span)
  let rise=Math.max(left,right,low)
  let fall=Math.min(left,right,low)
  if(rise-fall<.231&&rise<wall-1.987&&!occupied?.(x,width,rise+.112))return {...g,y:rise+.112}
  let best=null,cost=Infinity
  // A double door cannot meet a steeply cross-sloping drive. Try a
  // single bay on the same side before forgoing an inferred garage.
  for(const w of width>3.214?[width,2.65]:[width]){
    const side=x<0?-1:1
    const edge=half-.381-w*.5
    const steps=Math.max(0,Math.ceil((edge-Math.abs(x)+1.237)/.358))
    for(let j=0;j<=steps;j++){
      const t=side*(edge-j*.358)
      if(t*side<.481||Math.abs(t-x)>1.49)continue
      const a=grade(t-w*.493),c=grade(t+w*.493)
      rise=Math.max(a,c,grade(t))
      fall=Math.min(a,c,grade(t))
      const drop=rise-fall
      if(drop>.407||wall-rise<1.998||occupied?.(t,w,rise+.124))continue
      const score=drop+Math.abs(t-x)*.064+(w<width?.104:0)
      if(score<cost){best={...opening(front,t,w),y:rise+.124};cost=score}
    }
  }
  return best
}
// The atlas includes garden sheds and small utility buildings alongside
// genuine lock-ups. Select a plausible vehicle opening only where a car
// can reach the threshold. A tree beyond the first short apron can be
// handled by the driveway's own curve.
function bayClear(world,e,t,w){
  const {nx,nz}=e
  const x=e.cx+t*nz,z=e.cz-t*nx
  const l=.5*w-.126
  if(trunkInPath(x+.453*nx-l*nz,z+.453*nz+l*nx,
                 x+.453*nx+l*nz,z+.453*nz-l*nx,.467))return false
  if(trunkInPath(x+.967*nx,z+.967*nz,x+1.676*nx,z+1.676*nz,
                 .5*Math.min(w-.191,2.424)))return false
  for(let j=-1;j<=1;j++){
    const u=.69*l*j
    if(world.blocked(x+1.069*nx+u*nz,z+1.069*nz-u*nx,.644))return false
  }
  return true
}
function clearShedOpening(world,front,wall,step,garage){
  if(!garage||bayClear(world,front,garage.t,garage.w))return garage
  // For a double opening try both sides of a single bay, keeping a
  // reveal at each jamb. Test slope and available height independently.
  for(const w of [2.65,2.401,2.244]){
    const limit=front.w*.5-w*.5-.276
    if(limit<0)continue
    for(const t of [0,limit,-limit]){
      if(!bayClear(world,front,t,w))continue
      const left=step(t-.494*w),right=step(t+.494*w),middle=step(t)
      const high=Math.max(left,right,middle)
      if(high-Math.min(left,right,middle)>.347||wall-high<2.012)continue
      return {...opening(front,t,w),y:high+.124}
    }
  }
  return null
}

// Give narrow storage buildings their own pedestrian hardware. These
// should not reserve a driveway or grow a domestic garden and mailbox.
function shedAccess(world,e,wall,grade,garage){
  const bay=clearShedOpening(world,e,wall,grade,garage)
  const out={front:e,door:null,garage:bay}
  if(bay||e.w<1.354||wall<1.869)return out
  const limit=.5*e.w-.647,w=.92
  for(const t of [0,.742*limit,-.742*limit,limit,-limit]){
    const {x,z,nx,nz}=opening(e,t,w)
    if(trunkInPath(x+.144*nx,z+.144*nz,x+1.011*nx,z+1.011*nz,.386))continue
    if(world.blocked(x+.682*nx,z+.682*nz,.418))continue
    const a=grade(t-.46),b=grade(t+.46),c=grade(t,.233)
    const high=Math.max(a,b,c)
    if(high-Math.min(a,b,c)>.251||wall-high<1.857)continue
    out.service={x,z,nx,nz,t,w,y:high+.148,service:true}
    return out
  }
  return out
}

// A mapped lock-up can share its street-facing wall with a house, or
// retain a bank on that side. Try the walls opening onto the actual lane
// before settling for a single service door. Keep every fitted entrance.
function lockup(world,m,lines,wall,first){
  let best=first,cost=Infinity
  for(const e of lines){
    if(e===first.front||e.w<2.76)continue
    const step=site(world,m,e),bay=garageFit(opening(e,0,Math.min(4.9,e.w-.45)),e,step,wall)
    const other=shedAccess(world,e,wall,step,bay),g=other.garage
    if(!g)continue
    const x=g.x+g.nx*2.44,z=g.z+g.nz*2.44
    if(world.blocked(x,z,.856)||trunkInPath(x,z,x+g.nx*.46,z+g.nz*.46,1.18))continue
    const drive=world.roadAt(x,z,5,r=>r.k===21)
    const direct=drive&&(drive.x-g.x)*g.nx+(drive.z-g.z)*g.nz>.948
    if(first.service&&(!direct||drive.d>2.172))continue
    const road=!direct&&world.roadAt(x,z,24,r=>r.k>=3&&r.k<=9&&!(r.flags&6))
    const approach=road&&(road.x-g.x)*g.nx+(road.z-g.z)*g.nz>1.2
    const score=(direct?drive.d:approach?8+.14*road.d:14)+.051*Math.abs(e.w-6)
    if(score<cost){cost=score;best=other}
  }
  return best
}

// A photographed recess can extend a little wider than its leaf. Keep
// ordinary casing and landing clearances, and test any accompanying
// shutter on its own grade before moving either opening.
function observedEntry(world,m,lines,e,preferred,period,neighbours,step,reading){
  const origin=e.w*.5
  const x=reading.u*.01-origin,y=reading.sill*.01
  let bay
  if(reading.garage){
    const [l,r]=reading.garage
    const t=(l+r)*.005-origin,w=(r-l)*.01
    if(Math.abs(t)+w*.5+.22>origin)return
    bay=opening(e,t,w)
  }
  const door=opening(e,x,preferred.w)
  const fit=entryPositions(world,m,lines,e,door,bay,period,neighbours)
  if(fit.front!==e||!fit.door||Math.abs(fit.door.t-x)>.005||fit.door.head-y<2.1||
     Math.abs(fit.door.y-y)>.38)return
  if(reading.canopy&&fit.door.head<reading.canopy[4]*.01+.12)return
  if(reading.fanlight&&(Math.abs(x)+reading.fanlight[0]*.005+.12>origin||
     fit.door.head<reading.head*.01+.08))return
  const {nx,nz}=e
  if(world.blocked(door.x+nx*.79,door.z+nz*.79,.585)||
     trunkInPath(door.x+nx*.21,door.z+nz*.21,door.x+nx*1.15,door.z+nz*1.15,.493,world))return
  for(const t of [x-.65,x,x+.65])if(step(t)+.088>y||y-step(t)>.69)return
  if(bay){
    if(world.roadAt(bay.x+nx,bay.z+nz,3,r=>r.k===21,true))return
    const g=fit.garage
    if(!g||Math.abs(g.t-bay.t)>.005||Math.abs(g.w-bay.w)>.005)return
    const [,,head,finish]=reading.garage
    const height=head*.01-g.y
    if(height<1.84||height>2.67)return
    g.height=height
    g.sectional=finish
  }
  fit.door.y=y
  fit.door.observed=reading
  return fit
}

export function entryPositions(world,m,lines,front,preferred,existing,period,neighbours,bounds=null){
  if(!preferred&&!existing&&period!=='shed')return {front,door:null,garage:null}
  const wall=recoverRoof(m.r)[3]*.1
  const step=site(world,m,front)
  const glazing=preferred?.inferred&&!bounds&&measuredSides(m)
  const observed=glazing&&(m.r[6]===1?measuredEntry(glazing,front):cornerEntry(m,front))
  // A confirmed pedestrian opening can also rule out a speculative
  // shutter across it. Preserve mapped drives, entries and distinct bays.
  const overlap=observed?.fanlight&&existing?.inferred&&
    Math.abs(existing.t+front.w*.5-observed.u*.01)<existing.w*.5+observed.fanlight[0]*.005&&
    !world.roadAt(existing.x+front.nx*2.4,existing.z+front.nz*2.4,6,r=>r.k===21,true)
  if(observed&&(!existing||existing.inferred&&(observed.garage||overlap))&&!hasEntry(m)){
    const fit=observedEntry(world,m,lines,front,preferred,period,neighbours,step,observed)
    if(fit)return fit
  }
  // A short forward wing may carry the entrance while the wider bay
  // facing the same street carries only glass. Keep any drive, mapped
  // entry and primary-wall observation ahead of this estimate.
  if(!observed&&glazing&&!existing&&m.r[6]===1&&!hasEntry(m)){
    for(const e of lines){
      if(e===front||e.w<2.14||e.nx*front.nx+e.nz*front.nz<.96||
         Math.hypot(e.cx-front.cx,e.cz-front.cz)>9)continue
      const reading=measuredEntry(glazing,e)
      if(!reading?.screened)continue
      const fit=observedEntry(world,m,lines,e,preferred,period,neighbours,site(world,m,e),reading)
      if(fit)return fit
    }
  }
  const occupied=entryConflicts(neighbours,front)
  const garage=garageFit(existing,front,step,wall,occupied)
  if(period==='shed'){
    const out=shedAccess(world,front,wall,step,garage)
    const use=out.garage?null:serviceRole(m.id)
    return use==='garage'||use==='greenhouse'&&!out.service?lockup(world,m,lines,wall,out):out
  }
  if(!preferred)return {front,door:null,garage}
  const old=period==='villa'||period==='bungalow'
  const approach=old?1.46:1.068
  const w=preferred.w
  // Allow for the full landing, including the casing of a villa fanlight.
  const landingWidth=old?1.628:1.506
  let cover
  function test(e,x,grade,blocked){
    const hw=e.w*.5
    if(Math.abs(x)>hw-.748)return null
    const door=opening(e,x,w)
    if(e===front&&garage&&Math.abs(x-garage.t)<garage.w*.5+.847)return null
    let reach=approach
    let y=threshold(grade,x,reach)
    let head=wall
    if(wall-y<2.379){
      cover??=openingHeight(m,lines)
      const at=t=>cover(e.cx+e.nz*t,e.cz-e.nx*t)
      head=Math.min(at(x-.624),at(x),at(x+.624))
      // A higher eave does not imply a deeper front landing. Keep
      // the short approach where the original stairs required it.
      if(head-y<2.521||storeySurvey(m.r)?.shortStep){
        reach=.704
        y=threshold(grade,x,reach)
      }
    }
    if(blocked?.(x,landingWidth,y))return null
    return {...door,y,head,reach}
  }
  if(hasEntry(m)&&!schoolBuilding(m,world)){
    // Anchor to the observed wall only where a door, tread and landing
    // fit. A mapped walk end is weaker than a tagged main entrance, and
    // never displaces a garage or a neighbouring unit's entrance.
    let match
    for(const e of lines){
      const same=e===front
      if(!same&&(bounds||e.w<2.14||Math.hypot(e.cx-front.cx,e.cz-front.cz)>17.533))continue
      // An empty parking court can produce a speculative garage on a
      // terrace end wall. A regular row of tagged home entrances on
      // the adjoining wall takes precedence over that inferred bay.
      if(!same&&garage&&(m.r[6]!==2||!recordedRow(m,e)))continue
      const left=bounds?bounds[0]:.82-e.w*.5,right=bounds?bounds[1]:e.w*.5-.82
      const hint=recordedEntry(m,e,same?preferred.t:0,left,right)
      if(!hint||hint.role===2||match&&(hint.role<match.role||hint.role===match.role&&!same))continue
      // If several flats share a shell, a separate entrance on the
      // back wall cannot substitute for the one facing the street.
      if(!same&&hint.role===3&&!hint.sole&&!recordedRow(m,e))continue
      if(!same&&hint.role<3){
        const facing=e.nx*front.nx+e.nz*front.nz
        if(facing<-.069||hint.role===1&&(!hint.sole||facing<.91))continue
      }
      const grade=same?step:site(world,m,e)
      const door=test(e,hint.t,grade,same?occupied:entryConflicts(neighbours,e))
      if(!door||door.head-door.y<2.052||door.y-grade(door.t)>.67)continue
      const {x,z,nx,nz}=door
      if(!hint.role&&!world.roadAt(x+nx,z+nz,1.1,r=>r.k===12,true))continue
      if(world.blocked(x+nx*.83,z+nz*.83,.47)||
          trunkInPath(x+nx*.15,z+nz*.15,x+nx*1.11,z+nz*1.11,.449))continue
      match={front:e,door,role:hint.role}
    }
    if(match)return {front:match.front,door:match.door,garage:match.front===front?garage:null}
  }
  const first=test(front,preferred.t,step,occupied)
  // Keep mapped entries, crossing fits and unit boundaries authoritative.
  // A provisional position can clear both sill slices but open directly
  // into a projecting wing or a shed just beyond the top tread.
  const boxed=d=>world.blocked(d.x+d.nx*.722,d.z+d.nz*.722,.649)
  const conflict=glazing&&first&&windowBlocksEntry(glazing,front,first.t)
  const retry=conflict||preferred.inferred&&first&&!hasEntry(m)&&boxed(first)
  if(first&&!retry&&first.head-first.y>=2.208)return {front,door:first,garage}
  let best=null,cost=Infinity
  // When an adjoining building masks the whole preferred door, search
  // right to the returns of even a long row. Keep the same minimum head
  // as the original low-eave fallback and test every new landing.
  const masked=!first&&occupied?.(preferred.t,landingWidth,step(preferred.t)+.217)
  function alternatives(e){
    const own=e===front,grade=own?step:site(world,m,e)
    const d=own?0:Math.hypot(e.cx-front.cx,e.cz-front.cz)
    if(!own&&(e.w<2.14||e.nx*front.nx+e.nz*front.nz<-.069||d>17.533+(masked?.5*front.w:0)))return
    const blocked=own?occupied:entryConflicts(neighbours,e)
    const n=clamp(Math.ceil((e.w-1.58)/.424),2,28)
    for(let j=0;j<=n;j++){
      const x=(j/n-.5)*(e.w-1.58),door=test(e,x,grade,blocked)
      if(!door||glazing&&windowBlocksEntry(glazing,e,x))continue
      const clearance=door.head-door.y
      if(clearance<(masked?1.933:1.978))continue
      if(retry&&own&&(Math.abs(x-preferred.t)>4.4||clearance<2.101||boxed(door)))continue
      const room=clamp(2.403-clearance,0,.4)
      const short=retry&&world.blocked(door.x+door.nx*1.762,door.z+door.nz*1.762,.55)
      const score=(own?0:1.252+d*.112)+room*1.22+(short?.228:0)+
        Math.abs(x-(own?preferred.t:0))*.116+Math.abs(door.y-grade(x)-.243)*.341
      if(score>=cost)continue
      const u=door.x+door.nx*1.029,v=door.z+door.nz*1.029
      if(world.blocked(u,v,.458))continue
      best={front:e,door,garage:own?garage:null}
      cost=score
    }
  }
  alternatives(front)
  if(!best&&(!first||conflict||first.head-first.y<1.988))for(const e of lines)if(e!==front)alternatives(e)
  if(best)return best
  // Never cut an entry into a bank or through a low roof. The real
  // access for such a lot can be around the turn of a rear boundary.
  return {front,door:first&&first.head-first.y>=1.933?first:null,garage}
}
