// Common wall registration checks for the 1 m and direct return passes.
import {bridgeClearances} from '../../src/auckland/archive.js'
import {within,nearSegment} from '../../src/auckland/world.js'
import {innerWalls} from '../../src/auckland/architecture-dripline.js'
import {dwelling} from '../../src/auckland/architecture-front.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {setbackRecord} from '../../src/auckland/architecture-setback-plan.js'
import {measuredRow} from '../../src/auckland/architecture-row-pitch.js'
import {nativeRoofs} from '../../src/auckland/architecture-native.js'
import {crownProfiles} from '../../src/auckland/architecture-roof-crowns.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {openingHeight} from '../../src/auckland/roofs.js'
export function protectedPlan(m,outline,lines,solar){
  const {r,id}=m
  return id<=0||r[6]!==1||!dwelling(r)||r[9]||r[10]?.length||r[11]?.length||!r[12]?.length||
       r[13]?.length||r[14]?.length||lines.length*2!==r[1].length||solar?.has(id)||
       crownProfiles(r)||nativeRoofs[id]||appearanceFor(id)||measuredSides(m)||serviceRole(id)||
       tierRecord(m,outline)||setbackRecord(m,outline)||measuredRow(m)||bridgeClearances.has(id)||
       landmark(m.x,m.z,id)
}

// Inspect affected corners and the whole wall recess. Keep existing
// approaches well clear and exclude close neighbouring structures.
export function clearance(world,m,lines,i){
  const n=lines.length,e=lines[i]
  const previous=lines[(i+n-1)%n],next=lines[(i+1)%n]
  for(const side of [previous,next]){
    if(Math.abs(e.nx*side.nx+e.nz*side.nz)>.135||side.w<1.62)return false
  }
  if(e.w<4.2)return false
  const count=Math.ceil(e.w/.63)
  for(let j=0;j<=count;j++){
    const x=e.x+(e.u-e.x)*j/count,z=e.z+(e.v-e.z)*j/count
    for(const f of lines)if(f!==e&&f!==previous&&f!==next&&nearSegment(x,z,f.x,f.z,f.u,f.v)<1.17)return false
    if(world.blocked(x,z,.754,other=>other.id!==m.id))return false
  }
  return true
}

export function verify(world,m,lines,mask,detail){
  const plan=innerWalls(lines,mask,detail)
  if(!plan)return false
  const level=openingHeight(m,lines)
  const path=lines.flatMap(e=>[e.x,e.z])
  for(let i=0;i<lines.length;i++){
    const e=plan.sides[i],before=lines[i]
    if(Math.abs(e.w-before.w)<.0001&&e.x===before.x&&e.z===before.z)continue
    if(e.w<1.05||e.nx*before.nx+e.nz*before.nz<.999999)return false
    const count=Math.ceil(e.w/.71)
    for(let j=0;j<=count;j++){
      const t=j/count,x=e.x+(e.u-e.x)*t,z=e.z+(e.v-e.z)*t
      // A shortened return may land on any original boundary. Ray
      // crossing alone gives different answers on opposite wall edges.
      if(!within(path,x,z)&&lines.every(f=>nearSegment(x,z,f.x,f.z,f.u,f.v)>1e-6))return false
      const ground=world.terrain(x,z),high=level(x,z)
      if(m.r[2]*.1+high-ground<2.56)return false
      const u=before.x+t*(before.u-before.x),v=before.z+t*(before.v-before.z)
      if(Math.abs(ground-world.terrain(u,v))>.152||Math.abs(high-level(u,v))>.184)return false
    }
  }
  return true
}
