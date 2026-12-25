// A corrected shed still needs usable ground in front of the leaf.
// Check the visible mesh height and continuous ground used for walking,
// including a step and the space to stand beyond the opening.
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {laneLinks} from '../src/auckland/architecture-lane-aprons.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {storageCheck} from './storage-clearance.mjs'

export function yardGradeCheck(world,m,old,record){
  const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
  const f=frontage(b,m),g=f?.service
  if(!g||f.garage||f.approach||laneLinks(b,m))return 'retained'
  const {x,z,nx,nz,t,w}=g
  if(Math.abs(t)+w*.5+.18>f.front.w*.5)return 'location'
  if(record[2]?Math.abs(t-old.t)>1.16:Math.abs(t)>.04)return 'station'
  for(const u of [-.36*w,0,.36*w]){
    let prior
    for(let i=1;i<=9;i++){
      const d=i*.14,a=x+nx*d+nz*u,c=z+nz*d-nx*u
      if(world.blocked(a,c,.13))return 'blocked'
      const bed=groundAt(b,a,c)+.132,drop=m.r[2]*.1+g.y-bed
      if(drop<-.096||drop>.224||Math.abs(bed-b.ground(a,c)-.132)>.048)return 'slope'
      if(i>1&&Math.abs(prior-bed)>.059)return 'cliff'
      prior=bed
    }
  }
  return storageCheck(world,m,old,record)
}
