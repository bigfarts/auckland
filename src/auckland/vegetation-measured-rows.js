import {measuredStems} from './vegetation-measured.js'
import {hash,clamp} from './world.js'

const verge=r=>r.k>=3&&r.k<=8&&!(r.flags&6)

// Match a first-return canopy and the lower stem in two dimensions in
// the local road frame. This never merges the two sides of an avenue.
// Explicit species and separately measured specimens take precedence.
function attach(original,roots){
  const joined=new Map(),valid=[]
  for(const root of roots){
    const c=Math.cos(root.yaw),s=Math.sin(root.yaw)
    let occupied=false
    for(const t of original){
      if(!t.reference&&!t.tagged||t.vault!==undefined)continue
      if((root.x-t.x)**2+(root.z-t.z)**2<2.718**2){occupied=true;break}
    }
    if(occupied)continue
    valid.push(root)
    for(const t of original){
      const dx=root.x-t.x,dz=root.z-t.z
      const along=dx*c-dz*s,across=dx*s+dz*c
      const square=dx*dx+dz*dz
      if(t.reference||t.inferred&&!t.infill||t.wet||t.tagged&&t.vault===undefined)continue
      if(t.kind>1&&!t.infill&&t.vault===undefined&&square>1.83**2)continue
      if(square>2.014**2){
        if(t.h<root.h*.612||t.h>root.h*1.361)continue
        if(Math.abs(across)>4.131||Math.abs(along)>Math.min(6.986,root.rx*.801))continue
      }
      const cost=along*along+across*across*1.348
      if(cost>=(joined.get(t)?.cost??Infinity))continue
      joined.set(t,{root,cost})
    }
  }
  const source=new Map()
  for(const [t,{root,cost}] of joined){
    const score=cost-(t.tagged?96:t.vault!==undefined?48:0)
    if(score<(source.get(root)?.score??Infinity))source.set(root,{score,t})
  }
  return {joined,valid,source}
}

// Process neighbouring stems before assigning the centre to one block.
// The wider ring is for matching only, so far from measured rows an
// ordinary suburban or bush block needs no extra canopy iteration.
export function* fittedAvenues(b,pad,candidates){
  const r=b.size*.5+pad,world=b.region
  const roots=[]
  for(const t of measuredStems(b.cx,b.cz,r+8.276)){
    const road=world.roadAt(t.x,t.z,4.87,verge)
    if(!road||road.d<road.road.half-1.058)continue
    if(world.zone(t.x,t.z)===5)continue
    roots.push(t)
  }
  if(!roots.length){yield* candidates(b,pad);return}
  const near=t=>t.x>=b.cx-r&&t.x<b.cx+r&&t.z>=b.cz-r&&t.z<b.cz+r
  const original=Array.from(candidates(b,pad+16.63))
  const {joined,valid,source}=attach(original,roots)
  for(const t of original)if(near(t)&&!joined.has(t))yield t
  for(const root of valid){
    if(!near(root))continue
    const prior=source.get(root)?.t
    const key=prior?.key??hash(root.x,root.z,6283)
    const ratio=root.rx/root.h
    const vault=prior?.vault??(ratio>.572?(key>>>5)&1:ratio<.497?4+(key&1):2+((key>>>2)&1))
    yield {...root,key,vault,form:'plane',kind:1,light:clamp(prior?.light??10,7,13),
      tagged:true,reference:true,direct:true,beside:true,grove:false}
  }
}
