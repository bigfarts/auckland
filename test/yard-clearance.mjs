// Used during registration and replay. No active survey inputs needed.
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {homes} from '../src/auckland/homes.js'
import {accessPaths,frontagePlan,usableRoad} from '../src/auckland/streetscape-access.js'
import {accessFinish} from '../src/auckland/access-surface.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {clearShutter,clearServiceDoor} from '../scripts/auckland/driveway-shutter.mjs'

// Probe the actual access paint calls and transformed rectangle.
class Pad{
  save(){}
  restore(){}
  beginPath(){}
  stroke(){}
  setLineDash(){}
  moveTo(){}
  lineTo(){}
  bezierCurveTo(){}
  transform(...matrix){this.matrix=matrix}
  fillRect(...rect){this.rect=rect}
  covers(x,z){
    const [a,b,c,d,u,v]=this.matrix,[l,t,w,h]=this.rect
    const i=a*(x-u)+b*(z-v),j=c*(x-u)+d*(z-v)
    return i>=l&&i<=l+w&&j>=t&&j<=t+h
  }
}
function gap(a,x,z,half){
  return nearSegment(x,z,a.ax,a.az,a.bx,a.bz)<half*half
}
function apron(world,b,m,f,p){
  const {garage:g}=f
  if(!p||!p.joined||!p.fullPaving||Math.hypot(p.ax-g.x,p.az-g.z)>.002)return 'apron'
  for(const close of [true,false]){
    const pad=new Pad()
    accessFinish(pad,p,close)
    if(!pad.covers(g.x,g.z))return 'sill gap'
    for(const a of [-.5,0,.5]){
      const u=a*g.w
      for(let d=.16;d<=3.86;d+=.28){
        if(!pad.covers(g.x+g.nz*u+g.nx*d,g.z-g.nx*u+g.nz*d))return 'edge gap'
      }
    }
  }
  for(const t of correctedTrees(b,11))if(gap(p,t.x,t.z,p.half+.13))return 'tree'
  const cuts=accessPaths(b,12)
  if(!cuts.some(a=>a.courtHouse===m.id&&a.drive&&a.half===p.half))return 'access'
  const prior=cuts.filter(q=>q.courtHouse!==m.id&&!q.joined)
  const guides=[...lotLines(world,m.x,m.z,46,0),...lotLines(world,m.x,m.z,46,1)]
  const fences=boundaryRuns(b,12)
  for(let j=1;j<=18;j++){
    const d=j/18,x=p.ax+(p.bx-p.ax)*d,z=p.az+(p.bz-p.az)*d
    if(guides.some(a=>gap(a,x,z,p.half-.06)))return 'boundary'
    if(fences.some(a=>gap(a,x,z,p.half)))return 'screen'
    if(prior.some(a=>gap(a,x,z,p.half+a.half-.19)))return 'existing'
  }
  for(let i=-3;i<=3;i++){
    const u=i*(p.half-.12)/3
    const a=p.ax+g.nz*u,c=p.az-g.nx*u
    const low=world.terrain(a,c)
    let prev=low
    for(let j=1;j<=18;j++){
      const d=j/18,x=a+d*(p.bx-p.ax),z=c+d*(p.bz-p.az)
      if(world.blocked(x,z,.15,q=>q.id!==m.id))return 'blocked'
      if(world.roadAt(x,z,.13,r=>usableRoad(r)||r.k>=10&&r.k<=16&&!(r.flags&6)))return 'public'
      const y=world.terrain(x,z)
      if(Math.abs(y-prev)>.102||Math.abs(y-low)>.21*3.86*d+.055)return 'slope'
      prev=y
    }
  }
}

export function checkYard(world,m,old,index){
  const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
  const f=frontage(b,m),q=frontagePlan(b,m)
  if(q?.foot||q?.drive||q?.shared||q?.observed)return 'other path'
  if(index>=0){
    if(!f.garage||!f.approach||f.service||Math.abs(f.garage.nx*old.nx+f.garage.nz*old.nz)>.128)return 'turn'
    const why=apron(world,b,m,f,f.approach)
    if(why)return why
  }else{
    if(!f.service||f.garage||f.approach)return 'service'
    const {x,z,nx,nz}=f.service
    const barriers=boundaryRuns(b,9)
    for(const d of [.27,.59,.93]){
      if(barriers.some(a=>gap(a,x+nx*d,z+nz*d,.37)))return 'fenced'
    }
  }
  for(const level of [0,1]){
    const v=level?new District(world,m.x-.01,m.z-.01,.02,level,1):b
    homes(v)
    const packet=v.finish()
    if(!packet.parts.length||!packet.parts.every(part=>part.p.every(Number.isFinite)))return 'mesh'
    if(clearShutter(packet,m,old))return 'former'
    if(index<0){
      if(!clearServiceDoor(packet,m,f.service))return 'service reveal'+level
    }else{
      const g=f.garage
      if(!clearShutter(packet,m,g))return 'bay reveal'+level
      const slab=packet.gardenSteps?.find(a=>a.lip&&Math.hypot(a.x-g.x+.214*g.nx,a.z-g.z+.214*g.nz)<.002)
      if(!slab||slab.lip.some(y=>Math.abs(y)>.445))return 'uneven lip'+level
    }
  }
}
