import {clearShutter} from '../scripts/auckland/driveway-shutter.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {directApron} from '../src/auckland/architecture-garage-grade.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'

// Replay the actual near and block meshes before accepting a proposal.
// In particular a landing on one wall can turn across an adjacent bay.
function clearSteps(s,g){
  const {e}=s
  const clear=(t,v)=>{
    const x=e.cx+t*e.nz+v*e.nx-g.x,z=e.cz-t*e.nx+v*e.nz-g.z
    const depth=x*g.nx+z*g.nz
    return depth<-.12||depth>4.48||Math.abs(x*g.nz-z*g.nx)>Math.max(1.29,g.w*.5-.08)
  }
  for(const t of [s.l,s.x,s.r])if(!clear(t,.04)||!clear(t,s.depth))return false
  for(let i=0;i<=s.count;i++)for(const side of [-.5,.5]){
    const u=side*s.width
    const free=s.turn?clear(s.originX+s.turn*i*s.run,s.originZ+u):clear(s.x+u,s.depth+i*s.run)
    if(!free)return false
  }
  return true
}

export function verify(world,q){
  const {id,x,z}=q
  const m=[...world.houses(x,z,.023)].find(h=>h.id===id)
  if(!m)return 'missing'
  for(const level of [0,1]){
    const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
    homes(b)
    const f=frontage(b,m),g=f?.garage||f?.wing?.garage
    if(!g||Math.hypot(g.x-q.gx,g.z-q.gz)>.006||Math.abs(g.w-q.width)>.001)return 'fit'
    if(g.w>=4){
      const pad=accessPaths(b,17).find(p=>p.courtHouse===id)
      if(!pad?.courtLane||!pad.joined||pad.half*2<g.w+.088||Math.hypot(g.x-pad.ax,g.z-pad.az)>.009)return 'pad'
    }
    if(!level){
      // Check both halves of the selected opening as well as its centre.
      const half=g.w*.5-.25
      if(trunkInPath(g.x+g.nx*.31,g.z+g.nz*.31,g.x+q.dx*3.94,g.z+q.dz*3.94,half,world))return 'tree'
      for(const a of [1.16,1.72,2.25,2.96,3.45,3.94]){
        for(const u of [-1,0,1]){
          const px=g.x+a*q.dx+g.nz*u*(half-.31),pz=g.z+a*q.dz-g.nx*u*(half-.31)
          if(world.blocked(px,pz,.32))return 'block'
        }
      }
      const p=frontagePlan(b,m),s=stepPlan(world,m,f)
      if(p?.drive&&!p.drive.joined||p?.observed)return 'cut'
      if(!p&&f.garage&&f.near&&directApron(world,m,g,f.near.road))return 'kerb'
      if(q.foot&&!p?.foot)return 'path'
      if(q.door){
        if(!s||!f.door||s.room<1.992||!clearSteps(s,g))return 'steps'
        if(Math.hypot(f.door.x-q.door[0],f.door.z-q.door[1])>.005)return 'door'
      }
    }
    const slab=b.gardenSteps?.find(a=>a.lip&&Math.hypot(a.x-g.x+.214*g.nx,a.z-g.z+.214*g.nz)<.002)
    if(!slab)return 'surface'+level
    if(!clearShutter(b.finish(),m,g))return 'recess'+level
    if(slab.steps[0]<1.299||slab.lip.some(v=>Math.abs(v)>.445))return 'slope'
  }
}
