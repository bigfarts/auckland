import {azimuth,originX,originZ,lynnPoint,nearLynn} from './streetscape-lynn.js'
import {platform} from './streetscape-lynn-levels.js'
import {departureScreen} from './station-furniture.js'
import {nearbyPlatforms} from './station-index.js'

// New Lynn has a surveyed trench and canopy of its own. The local
// platform-v axis there points north. Convert it once for the shared
// display geometry so both platform numbers face the correct tracks.
const title='New Lynn'
export const lynnDisplays={name:title,title,x:originX,z:originZ,yaw:azimuth,order:0,boards:[]}
for(const i of [0,4,9]){
  const u=-125.965+9.594*i+2.688
  const p=platform(u),centre=(p.n+p.s)*.5
  for(const side of [-1,1]){
    const v=-centre+side*1.982
    const [x,z]=lynnPoint(u,-v)
    lynnDisplays.boards.push({u,v,x,z,y:p.y,side,platform:side<0?1:2,
      height:3.434,arm:false})
  }
}
export function displayedStations(x,z){
  const s=nearbyPlatforms(x,z)
  return nearLynn(x,z)?[...s,lynnDisplays]:s
}
export function lynnBoards(b){
  if(!nearLynn(b.cx,b.cz))return
  const s=lynnDisplays
  b.at(s.x,0,s.z,s.yaw,()=>{
    for(const p of s.boards){
      if(!b.covers(p.x,p.z))continue
      b.at(p.u,p.y,p.v,0,()=>departureScreen(b,s,p))
    }
  })
}
