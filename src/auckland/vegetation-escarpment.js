// The ground model includes the motorway excavation. Where a canopy
// return is over its steep face the root is normally on the vegetated
// margin above it. Keep the surveyed crown, then fit its root. Work in
// metres independent of the streaming grid and of tree detail level.
import {nearCut} from './streetscape-retaining.js'

// At the Hamilton Road sandstone ledge the highest leaf is up to eight
// metres seaward of the tree's base. The ground directly below that
// return is a tidal shelf. Register the support against the bank before
// clipping by streaming tile (two trunks cross a tile boundary).
// LINZ BA31_1000_3548, 2024 class 2 ground and lower class 3–5 clusters.
// Stem XY, estimated upper crown centre XY, high canopy NZVD, radii.
const ledge=[
  [3601989322,-1187.25,-1804.461,-1187.67,-1806.4,14.37,7.5,6.17],
  [1527747171,-1157.24,-1799.626,-1161.47,-1804.38,20.66,10.25,8.5],
  [3567398724,-1136.37,-1809.04,-1139.09,-1811.66,19.66,11.92,11.92],
  [1658301542,-1121.08,-1824.74,-1118.33,-1825.09,22.15,8.29,7.35]
]
const peaks=new Set(ledge.map(([key])=>key))

export function ledgeTrees(b,r,trees){
  if(Math.abs(b.cx+1154)>r+42||Math.abs(b.cz+1812)>r+19)return
  for(let i=trees.length-1;i>=0;i--)if(peaks.has(trees[i].key))trees.splice(i,1)
  for(const [key,x,z,u,v,top,rx,rz] of ledge){
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const h=top-b.ground(x,z)
    trees.push({key,x,z,h,rx,rz,dx:u-x,dz:v-z,kind:2,form:key&1?'rock':'coast',
      reference:true,grove:true,bluff:true,bankLean:.58,rootForm:2,light:6.76})
  }
}

const radius=.684
function normal(b,x,z){
  const u=b.ground(x+radius,z)-b.ground(x-radius,z)
  const v=b.ground(x,z+radius)-b.ground(x,z-radius)
  const d=Math.hypot(u,v)
  return {x:u/(d||1),z:v/(d||1),grade:d/(2*radius)}
}

const probeAngles=[0,.536,-.536].map(a=>[Math.cos(a),Math.sin(a)])
export function slopeRoot(site,t,root,y,r){
  if(!r||t.wet||t.tagged||t.measuredTop||t.direct||t.reference||t.inferred||
     t.campus||t.deck||t.avenue||t.recovered||root.well||t.vault!==undefined)return
  const {x,z,beside}=root,{block:b,world}=site
  const fw=world.motorways
  // Preserve natural cliffs and mapped retaining walls. A high bank
  // counts only if this actual road lowered the soil at the stem.
  const ground=world.terrain(x,z)
  if(ground-y<.058||nearCut(world,x,z,r+.293))return
  const up=normal(b,x,z)
  if(up.grade<1.189)return
  const limit=Math.min(2.269,.286*t.h+.387,Math.max(t.rx,t.rz)*.779)
  const top=ground+t.h
  let best=Infinity,fit
  for(let d=.388;d<=limit&&d<best;d+=.391){
    for(const [c,s] of probeAngles){
      const u=x+d*(c*up.x+s*up.z),v=z+d*(c*up.z-s*up.x)
      const h=b.ground(u,v),rise=h-y
      if(rise<.126||Math.abs(h-ground)>Math.min(.312*t.h,1.547))continue
      const grade=normal(b,u,v).grade
      if(grade>.892||site.bedRadius(u,v,r,1.41)<r)continue
      // Account for the downhill side of the trunk flare. A narrow
      // sample at the centre can sit on grass while the visible lip
      // of the trunk still projects through the rock face.
      const rim=.376+r*1.287
      const drop=(h-b.ground(u-up.x*rim,v-up.z*rim))/rim
      const score=d+grade*1.148+Math.abs(s)*.437+Math.abs(h-ground)*.377+
        Math.max(0,drop-.657)*3.18
      if(score>=best||!site.vacant(u,v,r)||!site.clear(u,v,Math.max(.513,r+.218),r+.487))continue
      if(site.paved(u,v)||fw.obscures(u,v,h,top-h,Math.max(.68,r+.276)))continue
      const deck=world.bridges.at(u,v,h,null,.912)
      if(deck&&!deck.freeway&&deck.height<top+1.31)continue
      best=score
      fit={x:u,z:v,y:h,beside,h:top-h}
    }
  }
  return fit
}
