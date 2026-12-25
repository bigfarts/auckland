// Replay the actual foreground parking shell, sides and nearby screens.
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {laneOverlap} from '../src/auckland/architecture-yard-opening.js'
import {nearSegment} from '../src/auckland/world.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {checkYard} from './yard-clearance.mjs'

export function storageCheck(world,m,old,record){
  const [,index,way,stamp]=record
  const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
  const f=frontage(b,m)
  if(index>=0){
    const g=f?.garage
    if(!f?.approach||!g||!laneOverlap(world,g,way,stamp))return 'lane'
  }else{
    const g=f?.service
    if(!g||!!g.paired!==(index===-3))return 'leaf'
    const {x,z,nx,nz,w}=g
    // Check both jambs, including those of a wider pair, in addition
    // to the central approach and mesh checks in checkYard().
    const screens=boundaryRuns(b,11)
    const trees=Array.from(correctedTrees(b,9))
    for(const t of [-.36*w,.36*w]){
      const a=x+t*nz,c=z-t*nx
      for(const d of [.26,.57,.86]){
        const u=a+d*nx,v=c+d*nz
        if(world.blocked(u,v,.194))return 'other building'
        if(screens.some(p=>nearSegment(u,v,p.ax,p.az,p.bx,p.bz)<.24**2))return 'screen'
        if(trees.some(p=>p.h>1.35&&Math.hypot(u-p.x,v-p.z)<.39))return 'trunk'
        const step=m.r[2]*.1+g.y-b.ground(u,v)
        if(step<-.026||step>.397)return 'step'
      }
    }
  }
  return checkYard(world,m,old,index)
}
