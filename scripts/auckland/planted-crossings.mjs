// Exercise the same unmodified shell, footpath, adjoining plots and
// collisions with and without the proposed garage suppression.
import {isDeepStrictEqual as same} from 'node:util'
import {district} from '../../test/district.mjs'
import {shutterSite,shutterLayout} from './shutter-layout.mjs'
import {clearShutter,closedBay} from './driveway-shutter.mjs'
import {nearSegment} from '../../src/auckland/world.js'
import {District} from '../../src/auckland/batch.js'
import {homes} from '../../src/auckland/homes.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {stepPlan,stoopHeight} from '../../src/auckland/architecture-steps.js'
import {entranceModel} from '../../src/auckland/architecture-entry-facets.js'
import {gardenStamp} from '../../src/auckland/architecture-garden-entry.js'
import {frontagePlan,accessPaths} from '../../src/auckland/streetscape-access.js'
import {boundaryRuns,frontageFixtures} from '../../src/auckland/streetscape-fronts.js'
import {vehicleReading,crossingObservation} from '../../src/auckland/streetscape-vehicle-survey.js'
import {walkReading} from '../../src/auckland/streetscape-entrance-walks.js'
import {footStation} from '../../src/auckland/streetscape-foot-gates.js'
import planted from '../../src/auckland/architecture-planted-drives.js'

const path=p=>[p.ax,p.az,p.bx,p.bz,p.half,p.kind,p.height,p.drive,p.driveTone,p.joined,p.slot,
  p.courtHouse,p.lawnStart,p.entranceWalk,p.gateStation,p.t,p.slab,p.kerbHalf,p.maskOnly]
const stairs=p=>[p.x,p.y,p.l,p.r,p.width,p.depth,p.count,p.run,p.rise,p.turn,p.canopy,
  p.originX,p.originZ,p.flush,p.room,p.base]
const near=(a,b,scale=.001)=>a.every((v,i)=>Math.abs(v-b[i])<=scale)
const entries=site=>[site.m.r,site.q.f.door,site.q.foot,site.q.road.id,site.q.rim,site.q.path,
  stairs(site.steps)]
const blocked=(items,x,z,r)=>items.some(p=>nearSegment(x,z,p.ax,p.az,p.bx,p.bz)<r*r)

function read(book,key,id,record,old){
  const {m,b}=shutterSite(book,key,id)
  const {world}=book
  const q=frontagePlan(b,m)
  if(!q?.f?.door||!q.foot||q.observed||q.shared||q.terraces||q.unit||q.lane||
    q.foot.observed||q.foot.joined||q.foot.walkEnd||q.foot.lawnStart||q.f.approach||
    q.lot?.guide?.apron||q.lot?.guide?.trace||q.lot?.guide?.frontHint>>>8||
    vehicleReading(m)||crossingObservation(q)||walkReading(q)||footStation(q)!=null)return 'survey'
  const {f,drive:p,foot:a}=q
  const {door:d,garage:g}=f
  const steps=stepPlan(world,m,f)
  if(!steps||steps.room<1.97)return 'landing'
  if(old){
    if(!f.gardenFront||g||p||q.paths.some(a=>a.drive))return 'active'
    if(!same(entries(old),entries({m,q,steps})))return 'walk'
  }else{
    if(!g?.inferred||g.observed||d.observed||!p||p.observed||p.joined||p.side||p.pad||
      p.landing||p.maskOnly||p.slot||!near([g.x,g.z],[p.ax,p.az],.04))return 'prior'
    const form=entranceModel(m)
    if(form.r!==m.r||gardenStamp(form,f)!==record[0]||
      !near([p.bx-g.x,p.bz-g.z,p.half],record.slice(1).map(v=>v*.01),.0051))return 'stale'
  }
  const depth=Math.max(19,Math.ceil(q.depth+4))
  const screens=boundaryRuns(b,depth)
  const fixtures=frontageFixtures(b,depth)
  const paths=accessPaths(b,depth)
  if(!old&&!paths.includes(p))return 'ownership'
  const links=paths.filter(v=>v!==p).map(path)
  const state={links,cuts:paths.garageCuts?.map(path),screens:screens.map(path),fixtures,
    heights:[.085,.32,.57].map(v=>stoopHeight(world,m,d.x+v*d.nx,d.z+v*d.nz))}
  if(!Number.isFinite(state.heights[0]))return 'level'
  if(old){
    for(const key of Object.keys(state))if(!same(state[key],old.state[key]))return key
  }else{
    for(let reach=.27;reach<1.23;reach+=.224){
      const x=d.x+d.nx*reach,z=d.z+d.nz*reach
      if(world.blocked(x,z,.225)||blocked(screens,x,z,.385))return 'threshold'
    }
    const n=Math.ceil(Math.hypot(a.ax-a.bx,a.az-a.bz)/.27)
    for(let j=0;j<=n;j++){
      const u=j/n,x=a.ax+u*(a.bx-a.ax),z=a.az+u*(a.bz-a.az)
      if(blocked(screens,x,z,.39)||world.blocked(x,z,.24,r=>r.id!==id)||
        fixtures.some(o=>Math.hypot(x-o.x,z-o.z)<.27+o.r))return 'obstruction'
    }
    for(const other of paths){
      if(other===p||!other.drive)continue
      for(let reach=.23;reach<4.6;reach+=.35){
        const x=g.x+g.nx*reach,z=g.z+g.nz*reach
        if(nearSegment(x,z,other.ax,other.az,other.bx,other.bz)<(other.half+g.w*.5-.12)**2)return 'overlap'
      }
    }
  }
  return {m,q,steps,state}
}

function geometry(book,key,id,site,old){
  const {m}=shutterSite(book,key,id)
  const layout=shutterLayout(book.world,m)
  if(old)for(const k of ['solids','distant','fixtures'])if(!same(layout[k],old.layout[k]))return k
  const g=(old??site).q.f.garage
  for(const level of [0,1]){
    const b=new District(book.world,m.x-.01,m.z-.01,.02,level,1)
    homes(b)
    const f=frontage(b,m)
    if(!same(f?.door,site.q.f.door)||!same(f?.garage,site.q.f.garage))return 'layout'
    const mesh=b.finish()
    if(old){
      if(clearShutter(mesh,m,g)||!closedBay(mesh,m,g))return 'wall'
    }else if(!clearShutter(mesh,m,g))return 'missing'
  }
  site.layout=layout
}

export function plantedCrossings(pages,proposals,guard){
  const saved=new Map(planted)
  const a=district(),b=district()
  const accepted=new Map(),failed=new Map()
  const load=()=>{
    planted.clear()
    for(const [id,row]of proposals)planted.set(id,row)
  }
  try{
    for(const [key,ids] of Object.entries(pages)){
      const candidates=new Map()
      planted.clear()
      for(const id of ids){
        const old=read(a,key,id,proposals.get(id))
        if(typeof old==='string')failed.set(id,old)
        else candidates.set(id,{old})
      }
      load()
      for(const [id,item]of candidates){
        const site=read(b,key,id,proposals.get(id),item.old)
        if(typeof site==='string'){failed.set(id,site);continue}
        item.site=site
      }
      planted.clear()
      for(const [id,{site,old}]of candidates){
        if(!site)continue
        const reason=geometry(a,key,id,old)
        if(reason)failed.set(id,reason)
      }
      load()
      for(const [id,{site,old}]of candidates){
        if(failed.has(id))continue
        const reason=geometry(b,key,id,site,old)
        if(reason){failed.set(id,reason);continue}
        const {f,drive:p}=old.q
        if(guard)guard(old.m,f,proposals.get(id))
        accepted.set(id,{key,edge:[f.garage.x,f.garage.z,f.garage.nx,f.garage.nz,f.garage.w],
          length:Math.hypot(p.bx-p.ax,p.bz-p.az),steps:old.steps.count,upper:old.m.r[7]===2})
      }
    }
  }finally{
    planted.clear()
    for(const [id,row]of saved)planted.set(id,row)
  }
  return {accepted,failed}
}
