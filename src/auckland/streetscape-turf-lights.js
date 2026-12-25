// Measured outer lamp banks on six hockey and two grass pitches.
// Opposed rows share a single mast and a single collision solid.
// See scripts/auckland/turf-lights.md for controls and omissions.
import {structureStamp} from './architecture-plan-stamp.js'
import {fieldTurfs} from './streetscape-field-turfs.js'
import {teamAreas} from './streetscape-team-areas.js'
import {hockeySurround} from './streetscape-hockey-paths.js'
import {hockeyBank} from './streetscape-hockey-masts.js'
import {groundAt} from './streetscape-height.js'

// Pitch frame in metres, rendered grade, angle of the bar in plan,
// tier tops NZVD2016. Head arrangement, spacing and displacement from
// the shaft for the corresponding tiers. The opposite reach is signed.
const rows=[
  [999818136,[[3,1.18,.52],[3,1.18,-.52]],[
    [-17.48,-37.35,31.83,0,49.24,48.27],
    [17.44,-37.17,31.39,0,49.18,48.13],
    [52.29,-37.09,32.02,0,49.01,47.96]
  ]],
  [999818136,[[3,1.18]],[
    [-51.2,32.8,32.7,0,50.68],[-20.91,34.03,32.59,0,50.65],
    [20.76,34.12,32.81,0,50.53],[50.87,32.75,33.15,0,50.66]
  ]],
  [999818137,[[3,1.18]],[
    [-17.42,-34.51,30.77,0,48.45],[17.54,-33.66,31.17,0,48.47],
    [52.32,-33.65,31,0,48.23]
  ]],
  // The lights project from the supports. The four road-side
  // footprints are behind the laser centres in the shadow survey.
  [999818138,[[3,1.18,.53]],[
    [-51.97,33.92,33.94,0,52.06],[-21.03,35.53,34.09,0,52.03],
    [20.89,33.27,34.43,0,52.02],[51.90,33.18,34.61,0,51.97]
  ]],
  [999818138,[[3,1.15,.40]],[
    [-51.93,-32.82,33.78,0,52.03],[51.52,-33.45,33.73,0,52.25]
  ]],
  [999818139,[[6,.996],[5,1.02],[4,1.01],[5,1.02]],[
    [-52.32,-34.01,31.88,-.79,57.87,57.12,50.34,49.72]
  ]],
  [999818139,[[5,1.057],[5,1.057],[5,1.054],[4,1.039]],[
    [-17.15,-37.29,31.78,0,57.58,56.66,50.43,49.55],
    [16.85,-37.25,31.83,0,57.71,56.64,50.42,49.51]
  ]],
  [82249070,[[3,.833]],[
    [52.81,-32.45,10.27,.72,26.42],[-52.42,31.81,11.02,.66,26.57],
    [-18.07,31.97,10.35,0,26.66],[18.06,32.08,10.31,0,26.55]
  ]],
  [82249070,[[3,.943,.39]],[
    [-18.15,-32.51,10.27,0,26.46],[17.93,-32.47,10.31,0,26.58]
  ]],
  [295585327,[[2,1.026,.569],[2,.948]],[
    [-52.72,-35.3,10.89,-.79,25.59,23.91],[51.98,-35.62,11.04,.44,25.43,23.62],
    [-52.83,35.43,10.62,.53,25.25,23.58],[52.16,35.41,10.32,-.24,25.38,23.57]
  ]],
  [295585327,[[2,1.645,.458],[2,.948]],[
    [-18.21,31.87,10.28,0,25.37,23.65],[18.15,31.86,10.29,0,25.18,23.51]
  ]],
  [295585327,[[2,1.645,.548],[2,.948]],[
    [-18.32,-35.36,10.67,0,25.64,23.91],[18.12,-35.57,10.65,0,25.74,24.03]
  ]]
]

// Madills Farm Recreation Reserve. Two lighted grass pitches, with
// four single bars and two double bars. An edge pitch registration
// on either page carries the same normalized decimetre signature.
const west=328526669,east=328526678
function grassPitch(s){
  if(s?.j!==-1||s.i!==6&&s.i!==7||!s.a)return false
  const stamps=new Set()
  for(const [k,,p] of s.a)if(k===4&&p.length===10){
    const q=s.i===6?p.map((v,i)=>i%2?v:v-12000):p
    stamps.add(structureStamp([0,q,0]))
  }
  return stamps.has(3036385457)&&(s.i===6||stamps.has(699274061))
}
const grass=[
  [east,8554.19,-94.91,2.73,19.95],
  [east,8537.5,-13.81,2.37,19.75],
  [east,8461.86,-33.23,3.06,20.11,20.03],
  [east,8484.03,-113.83,3.11,20.13,20.04],
  [west,8413.94,-132.59,3.41,20.5],
  [west,8391.61,-52.27,3.34,20.5]
].map(([way,x,z,grade,h,reverse],i,sites)=>{
  // Two posts per sideline, spaced 81–84 m apart. Aim the aggregate
  // pool towards the middle of that interval at the far side of the
  // 62.3 m pitch. Keep the metal bar and lenses on the surveyed axis.
  const [,a,b]=sites[i^1],yaw=1.308+(way===east?Math.PI:0)
  const along=(a-x)*Math.cos(yaw)-(b-z)*Math.sin(yaw)
  return {way,x,z,grade,yaw,check:grassPitch,focus:Math.atan2(along*.5,62.3),
    banks:reverse?[[h,3,1.058,.529],[reverse,3,1.058,-.529]]:[[h,3,1.058]]}
})

export const turfLights=rows.flatMap(([way,layout,sites])=>{
  const [,x,z,c,s]=fieldTurfs.find(r=>r[0]===way)
  return sites.map(([u,v,grade,a,...heights])=>({
    way,x:x+c*u-s*v,z:z+s*u+c*v,grade,yaw:Math.atan2(-s,c)-a+(v>0?Math.PI:0),
    banks:heights.map((h,j)=>[h,...layout[j]]),
    check:way===82249070||way===295585327?teamAreas:hockeySurround
  }))
}).concat(grass)
const route=r=>!(r.flags&6)&&(r.k<=14||r.k===16||r.k===17||r.k===21)
export function turfMasts(b){
  for(const {x,z,grade,yaw,banks,check,focus} of turfLights){
    if(!b.covers(x,z)||!check(b.region.at(x,z)))continue
    const y=groundAt(b,x,z)
    if(!(Math.abs(y-grade)<.43)||b.region.blocked(x,z,.27)||b.region.roadAt(x,z,.27,route))continue
    hockeyBank(b,x,z,y,banks,yaw,false,focus)
  }
}
