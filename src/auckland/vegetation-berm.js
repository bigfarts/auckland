// Low, separate crowns on grass berms. Keep the survey cap where
// observed and find a root with room between the lane and the walk.
// A tree that cannot fit here should never cross into a garden.
import {pulseCrowns} from './vegetation-verge-pulses.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {smallCrowns} from './vegetation-berm-data.js'
import {touchesFurniture} from './vegetation-furniture.js'
import {sealDistance} from './road-footprint.js'
import {hash} from './world.js'

const road=r=>r.k>=4&&r.k<=8&&!(r.flags&6)
const pages=new WeakMap()

function decode(tile){
  if(pages.has(tile))return pages.get(tile)
  const id=tile.x/1200+'_'+tile.z/1200
  const code=smallCrowns[id]
  let trees
  if(code){
    const a=atob(code)
    trees=[]
    for(let i=0;i<a.length;i+=6){
      const x=tile.x+(a.charCodeAt(i)+256*a.charCodeAt(i+1))*.1
      const z=tile.z+(a.charCodeAt(i+2)+256*a.charCodeAt(i+3))*.1
      const h=a.charCodeAt(i+4)*.05,r=(a.charCodeAt(i+5)&31)*.1
      const light=6+(a.charCodeAt(i+5)>>5)
      trees.push({x,z,h,r,light,key:hash(x,z,73671)})
    }
  }
  // The first-return records have finer positions, their own surveyed
  // ground and an explicit road signature. Keep all older roots first.
  const raw=pulseCrowns[id]
  if(raw){
    trees??=[]
    for(const row of raw)trees.push(pulseCandidate(tile,row))
  }
  pages.set(tile,trees)
  return trees
}

export function pulseCandidate(tile,[u,v,top,radius,light,roadID,stamp,datum]){
  const x=tile.x+u*.01,z=tile.z+v*.01
  return {x,z,h:top*.05,r:radius*.1,light,roadID,stamp,datum:datum*.01,key:hash(x,z,73671)}
}

export function bermRoot(site,t){
  const {world,block:b}=site
  const street=world.roadAt(t.x,t.z,3.33,road)
  if(!street||!site.vacant(t.x,t.z,1.366))return
  const {road:r}=street
  if(t.roadID!=null&&(r.id!==t.roadID||laneStamp(r.r)!==t.stamp))return
  const sign=street.side<0?-1:1
  const nx=r.tz*sign,nz=-r.tx*sign
  const gap=street.d-r.half
  let best,quality=-Infinity
  // Score bends and drive crossings in the same coordinate frame
  // as the point cloud. Prefer a small shift to the centre of the
  // usable grass strip over an unnecessary pinch of the crown.
  const test=(width,d)=>{
    const x=t.x+(width-gap)*nx+d*r.tx,z=t.z+(width-gap)*nz+d*r.tz
    const move=Math.hypot(gap-width,d)
    if(move>Math.min(1.41,t.r*.934+.284)||width<.483||width>2.86)return
    if(t.roadID!=null&&move>Math.min(.60,.46*t.r))return
    if(sealDistance(world,x,z,.547)<.524||!site.clear(x,z,.487,.97)||site.paved(x,z))return
    if(!site.vacant(x,z,1.342)||touchesFurniture(site,x,z,.707))return
    let space=.48
    for(const v of [.679,.914,1.186,1.477]){
      if(!site.clearOfPaths(x,z,v))break
      space=v
    }
    const score=Math.min(t.r,space)-move*.447
    if(score<=quality)return
    best={x,z,space}
    quality=score
  }
  test(gap,0)
  for(const width of [.64,.853,1.083,1.316,1.581,1.83,2.117,2.47,2.734])test(width,0)
  if(!best)for(const d of [.397,-.397,.756,-.756])for(const width of [.71,1.087,1.46,1.976])test(width,d)
  if(!best)return
  const {x,z,space}=best,y=b.ground(x,z)
  if(t.roadID!=null&&Math.abs(y-t.datum)>.23)return
  if(y<.324||world.bridges.at(x,z,y,null,.834)||world.motorways?.obscures(x,z,y,t.h,t.r))return
  const yaw=Math.atan2(-r.tz,r.tx)+(t.key&1?Math.PI:0)+((t.key>>4)&15)*.046-.345
  const rx=Math.min(t.r,t.h*.628)*(.817+Math.min(1,.937*space)*.183)
  const rz=Math.min(rx,space*1.24+.088)
  const f=Math.min(.631,.236/Math.max(.001,Math.hypot(x-t.x,z-t.z)))
  // Wider, denser, darker returns favour low evergreen branching.
  // Preserve the split between measured spread and growth habit.
  const broad=t.h>=2.76&&t.r>.506*t.h&&space>.873&&t.light<13
  return {x,z,y,h:t.h,rx,rz,yaw,dx:(t.x-x)*f,dz:(t.z-z)*f,light:t.light,hue:broad?[.941,.925,.721]:[.753,.88,.744],
    kind:broad?0:1,form:broad?'broad':'verge',raised:broad,key:t.key,beside:true,berm:true}
}

export function* bermTrees(site,r){
  const {cx,cz}=site.block
  // Reserve adjacent roots before clipping. The owner is always the
  // original survey cell, even if the root moves over a block edge.
  const near=r+3.812
  let extra
  for(const s of site.world.near(cx,cz,near)){
    const trees=decode(s)
    if(!trees)continue
    for(const t of trees){
      if(Math.abs(t.x-cx)>near||Math.abs(t.z-cz)>near)continue
      if(t.roadID!=null){
        (extra??=[]).push(t)
        continue
      }
      const a=bermRoot(site,t)
      if(!a)continue
      site.reserve(a)
      if(t.x>=cx-r&&t.x<cx+r&&t.z>=cz-r&&t.z<cz+r)yield a
    }
  }
  if(extra)for(const t of extra){
    const a=bermRoot(site,t)
    if(!a)continue
    site.reserve(a)
    if(t.x>=cx-r&&t.x<cx+r&&t.z>=cz-r&&t.z<cz+r)yield a
  }
}
