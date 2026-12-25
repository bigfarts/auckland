// Cornwall Park. Axis down the public path towards the Belvedere.
// Heights are NZVD2016. This datum is on the path, offset from the
// centre of the canopy outline, which includes the higher north hedge.
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'

export const pergola={id:-1451934148,stamp:3085581938,axis:[3514.6729,4415.801,-.123]}
const [x0,z0,a]=pergola.axis,c=Math.cos(a),s=Math.sin(a)
const fit=r=>r[0]===pergola.id&&structureStamp(r)===pergola.stamp
const checked=new WeakMap()
function present(tile){
  if(!tile?.b)return false
  if(!checked.has(tile))checked.set(tile,tile.b.some(fit))
  return checked.get(tile)
}

export function pergolaApproach(tile){
  const way=tile.r.find(q=>q[0]===12263863)
  if(!way||laneStamp(way)!==2117975961||!tile.b.some(fit))return
  // The shared nodes at the crossing path and lower landing are fixed.
  // Move just the isolated bend between the two Belvedere bollards.
  way[2]=492
  way[7].splice(10,2,22528,16287)
  // The existing walls enclose the court and both flanking walks.
  // Retain every opening, arc and any independently mapped finish.
  for(const wall of tile.l??[]){
    if(wall[0]!==5||wall[1]||wall[2])continue
    const stamp=wall[3].reduce((h,q)=>Math.imul(h^q,16777619),2166136261)>>>0
    if(stamp===2196163356||stamp===3861383268||stamp===515009933){
      wall[1]=11
      wall[2]='rock'
    }
  }
}

// The eastern landing spreads out into the circular court. Its sides
// run into the inner faces of the existing stone walls. Use a separate
// half-width on each side to avoid a lip under the wall openings.
export const landings=[
  [-24,2.46,2.46],[-9.27,2.46,2.46],[8.37,2.46,2.46],[11.21,2.46,2.46],
  [11.88,5.27,5.45],[12.88,6.52,7.16],[13.48,7.14,7.72],
  [14.51,8.03,8.63],[15.54,8.83,9.56],[16.57,9.39,10.02],
  [17.6,10.01,10.46],[18.48,10.54,10.78],[22,10.54,10.78],
  [25.87,10.54,10.39],[27.87,9.16,9.29],[29.78,7.5,7.72],
  [31.05,5.71,5.65],[32.21,3.61,3.57],[32.61,1.43,1.71]
]
export const treads=[13.48,14.51,15.54,16.57,17.6]
export function walkHeight(u){
  if(u<=8.37)return 88.568-.0203*u
  if(u<13.48)return 88.398+.0039*(u-8.37)
  if(u<17.6)return 88.303-.121*Math.floor((u-13.48)/1.03+1e-7)
  const d=Math.max(0,u-17.6)
  return 87.82-.024*d+.00068*d*d
}

function edge(u,v){
  const i=v<0?1:2
  for(let j=1;j<landings.length;j++){
    const p=landings[j-1],q=landings[j]
    if(u<=q[0])return p[i]+(q[i]-p[i])*Math.max(0,(u-p[0])/(q[0]-p[0]))
  }
  return landings.at(-1)[i]
}

export function pergolaFloor(x,z,world){
  if(x<3490||x>3549||z<4401||z>4428)return null
  const u=(x-x0)*c+(z-z0)*s,v=(z-z0)*c-(x-x0)*s
  if(u< -24||u>32.61||Math.abs(v)>edge(u,v)||!present(world?.at?.(x0,z0)))return null
  return walkHeight(u)
}

const clamp=t=>Math.max(0,Math.min(1,t))
export function pergolaGrade(tile,x,z,h){
  if(!present(tile))return h
  const u=(x-x0)*c+(z-z0)*s,v=(z-z0)*c-(x-x0)*s
  const wide=u>9?Math.max(edge(u,v),edge(u+2.55,v)):2.46
  const fade=clamp((u+27)*.5)*clamp((35.95-u)*.5)*clamp((wide+3.57-Math.abs(v))*.539)
  // Support the actual treads at each change in level. Avoid draping
  // the ground triangles across the nosing, including at the next LOD.
  const y=u>10.54&&u<20.14?88.418-.116*Math.max(0,u-12.94):walkHeight(u)
  return h+fade*Math.min(0,y-(u>10.54&&u<20.14?.337:.237)-h)
}

export const pergolaVolumes=[pergola.id,pergola.axis,[
  [-9.28,-3.21,.24,3.21,91.12,91.82],
  [.24,-3.21,9.84,3.21,90.9,91.38],
  [-9.01,-3.69,9.84,-2.89,89.73,91.1],
  [-9.01,2.89,9.84,3.69,89.68,91]
]]
