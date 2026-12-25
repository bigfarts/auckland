// The 2017 outlines on this site predate the new building by six years.
// Keep the OSM apartment identity. Both rings and the rooftop structures
// were remeasured from the 2024 point survey (see nathan-residences.md).
import {inventory,originalStamp} from './architecture-renewed.js'
import {laneStamp} from './architecture-plan-stamp.js'

export const nathanID=-1226630109
export const axis=[2685.15,760.45,Math.atan2(-48.6,43.85)]
const [x,z,a]=axis,c=Math.cos(a),s=Math.sin(a)
export function point(u,v){
  return [x+c*u-s*v,z+s*u+c*v]
}

// Three levels address the footpaths. A stone storey and a recessed
// bronze storey stand on the rear portion of the street-level plate.
function L(l,r,notch,back,south,front){
  return [[l,back],[l,south],[notch,south],[notch,front],[r,front],[r,back]]
}
export const plinth=L(-.55,65.27,41.46,-.57,23.19,35.09)
export const attic=L(1.68,63.22,43.12,-.36,22.94,31.90)
export const casings=[
  [10.19,1.48,22.2,12.78],[45.95,7.78,51.96,19.6]
]
function ring(path){
  return path.flatMap(([u,v])=>{
    const [px,pz]=point(u,v)
    return [Math.round((px-2400)*10),Math.round(pz*10)]
  })
}
export const deck=74.5,cap=81.3,screen=83.2
export const formerNathan=[[3961178,926356295],[3961180,3255563870],[-166256534247,593748560]]
const routes=[[7636407,3871360205],[616971254,2336971970],[1022567463,2326621268],
  [1118815683,1526825555],[1226630106,95047509],[1226630108,2346754786],[1423202360,2089438062]]
const upper=[[180,ring(attic)]]
for(const [l,t,r,b] of casings){
  upper.push([199,ring([[l,t],[l,b],[r,b],[r,t]])])
}
const record=JSON.stringify([nathanID,ring(plinth),633,112,112,0x918f88,3,5,0,'Nathan Residences',upper,[]])
export function nathanPlan(r){
  return r[0]===nathanID&&JSON.stringify(r)===record
}
export function replaceNathan({b,r}){
  if(!r||inventory(b)!==2811410578)return
  if(routes.some(([id,stamp])=>!r.some(q=>q[0]===id&&laneStamp(q)===stamp)))return
  const indices=formerNathan.map(([id,h])=>b.findIndex(q=>q[0]===id&&originalStamp(q)===h))
  indices.sort((a,b)=>b-a)
  if(indices.at(-1)<0)return
  for(const k of indices)b.splice(k,1)
  b.splice(indices.at(-1),0,JSON.parse(record))
}

// Each old roof is in the packed mesh only. The new shell replaces
// all three or none, independently of which walking pages are loaded.
export const nathanSpans=[175284,230466,[134022,273,1034294298,JSON.parse(record)],
  [134295,92,1630100032,null],[174207,22,2035022217,null]]
