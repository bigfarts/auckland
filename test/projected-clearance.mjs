import {walkState,verifyBay} from './pad-clearance.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {frontageFixtures} from '../src/auckland/streetscape-fronts.js'
import {crossingObservation} from '../src/auckland/streetscape-vehicle-survey.js'
import {footStation} from '../src/auckland/streetscape-foot-gates.js'
import {projectionStamp} from '../src/auckland/architecture-pad-openings.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {nearSegment} from '../src/auckland/world.js'

function read(world,m){
  const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
  const f=frontage(b,m),q=frontagePlan(b,m),foot=q?.foot
  if(!q||!f?.door||!f.near||f.units||f.court||f.slab||f.approach||!foot||
    q.shared||q.observed||q.unit||q.lane||q.terraces||foot.observed||foot.joined||
    foot.lawnStart!=null||foot.entranceWalk!=null||foot.gateStation!=null||
    crossingObservation(q)||footStation(q)!=null)return 'priority'
  const state=walkState(world,m,f,q)
  if(!state)return 'steps'
  return {state,f,q}
}

export function emptyWall(world,m){
  const snap=read(world,m)
  if(typeof snap==='string')return snap
  const {f,q}=snap
  if(f.garage||f.wing||q.drive)return 'occupied'
  const b=new District(world,m.x-.01,m.z-.01,.02,2,1)
  homes(b)
  return {...snap,stamp:projectionStamp(m,f),far:JSON.stringify(b.finish().parts)}
}

export function fittedWall(world,m,prior,row){
  const snap=read(world,m)
  if(typeof snap==='string')return snap
  const {f,q,state}=snap
  const g=f.garage||f.wing?.garage,p=q.drive
  if(!g||!g.padFinish||g.padFinish.opening||
    Math.abs(g.w-row[3]*.01)>.001||Math.abs(g.t-row[2]*.01)>.001)return 'fit'
  if(!p||p.side||p.joined||p.observed||p.fullPaving||p.landing||p.grassCentre||
    p.driveTone!==1||Math.hypot(g.x-p.ax,g.z-p.az)>.01||p.half<g.w*.5)return 'path'
  if(state!==prior.state)return 'walk'
  const {ax,az,bx,bz,half}=p
  if(sealDistance(world,bx,bz,3)>-.041)return 'seal'
  const length=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length
  if(Math.abs(dx*g.nz-dz*g.nx)>.224)return 'skew'
  // A recorded mineral crossing or a measured hole in a low wall
  // may serve another bay. Keep its centre in the clear path.
  const guide=q.lot?.guide
  if(guide){
    const gap=guide.frontHint>>>8
    const misses=u=>Math.abs((guide.ax+guide.tx*u-ax)*dz-(guide.az+guide.tz*u-az)*dx)>half-.287
    if(guide.apron&&misses((guide.apron&127)*.25))return 'apron'
    if(gap&&misses(((gap&255)+(gap>>>8))*.0625))return 'gate'
  }
  const n=Math.ceil(length/.48)
  for(const t of [0,half-.273,.273-half]){
    let last
    for(let i=0;i<=n;i++){
      const x=ax+i*(bx-ax)/n+t*dz,z=az+i*(bz-az)/n-t*dx
      const h=world.terrain(x,z)
      if(Math.abs(h-last)>.146)return 'grade'
      if(i>2&&world.blocked(x,z,.148))return 'wing'
      last=h
    }
  }
  const b=new District(world,ax-12,az-12,24,0,1)
  for(const s of frontageFixtures(b,15))
    if(nearSegment(s.x,s.z,ax,az,bx,bz)<(s.r+half-.232)**2)return 'fixture'
  return verifyBay(world,m,snap,prior.far)
}
