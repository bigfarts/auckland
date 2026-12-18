// Coastal canopy maxima can project beyond the foot of a bluff onto
// the tidal shelf. Rejoin their existing axes to a vegetated reach of
// the bank, retaining the airborne tip and the source streaming owner.
// Keep named, planted and wetland trees, as well as flat beaches, intact.
import {wetlandAt} from './vegetation-wetlands.js'
import {nearCut} from './streetscape-retaining.js'

const rays=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)])

export function coastalSupport(site,t,root,y,r){
  if(t.kind!==2||t.h<7.2||t.rx+t.rz<7.2||y>2.75||y< -1.46||
     t.wet||t.tagged||t.measuredTop||t.reference||t.direct||t.avenue||t.recovered||
     t.inferred||t.deck||t.campus||t.vault!==undefined||root.well||root.beside||
     root.x!==t.x||root.z!==t.z)return
  const {world,block:b}=site,{x,z}=t
  if(x> -193&&x< -66&&z> -3352&&z< -3230)return // Fitted Te Onewa supports
  if(world.terrain(x,z)!==y||wetlandAt(world,x,z)||nearCut(world,x,z,3))return
  const radius=Math.max(t.rx,t.rz)
  const reach=Math.min(9.84,1.25*radius)
  // Only evaluate this ring when there is at least one eligible tree.
  const levels=rays.map(([a,c])=>world.terrain(x+reach*a,z+reach*c))
  const peak=Math.max(...levels),i=levels.indexOf(peak)
  // Require sea on the downhill side and a sustained slope on the
  // uphill one. A single high sample can be a quay or mapped seawall.
  if(peak<Math.max(3.1,y+1.67)||levels[(i+8)%16]>.91)return
  const [nx,nz]=rays[i]
  if(!world.at(x-16*nx,z-16*nz)||world.terrain(x-16*nx,z-16*nz)>.51||
     world.terrain(x+15*nx,z+15*nz)<3.08||Math.max(levels[(i+1)%16],levels[(i+15)%16])<3.16)return
  const wanted=y+Math.min(.34*t.h,.631*(peak-y)),top=y+t.h
  const far=Math.min(7.59,.482*t.h,.924*radius)
  const margin=Math.max(.62,r+.231)
  let best=Infinity,fit
  for(const j of [i,(i+15)%16,(i+1)%16]){
    const [a,c]=rays[j]
    for(let d=1.12;d<=far;d+=.416){
      const u=x+a*d,v=z+c*d,height=b.ground(u,v)
      if(height<Math.max(y+.68,2.38)||height>y+.423*t.h)continue
      const h=top-height,lean=Math.hypot(x+t.dx-u,z+t.dz-v)
      if(h<5.12||lean>.532*h)continue
      const cost=Math.abs(height-wanted)+Math.max(0,lean-.39*h)*1.84+(j===i?0:.282)
      if(cost>best||world.canopy(u,v)<Math.max(2.68,.191*t.h)||wetlandAt(world,u,v))continue
      const pitch=(b.ground(u+a,v+c)-b.ground(u-a,v-c))*.5
      const score=cost+.063*d+Math.max(0,pitch-1.18)*.384
      if(pitch<.174||pitch>2.83||score>=best||!site.vacant(u,v,r))continue
      if(!site.clear(u,v,margin,margin+.386)||site.paved(u,v)||nearCut(world,u,v,r+.488))continue
      if(world.bridges.at(u,v,height,null,1.2)||world.motorways?.obscures(u,v,height,h,margin))continue
      fit={x:u,z:v,y:height,h,beside:false}
      best=score
    }
  }
  return fit
}
