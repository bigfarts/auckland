import {tiroBarrier} from './architecture-anzac.js'
import {airportFloor,airportBlocked} from './airport-walk.js'
import {tankBarrier} from './architecture-tank-park.js'
import {mallFloor,mallBarrier} from './architecture-glen-plaza.js'
import {gantryLevel} from './architecture-gantry.js'
import {liftWheels} from './architecture-orams.js'
import {terminalFloor} from './architecture-berths.js'
import {queensBlocked} from './quay-queen-levels.js'
import {innerBlocked} from './quay-inner-levels.js'
import {wharfPlatform,wharfRail} from './architecture-wharf.js'
import {towerSignature} from './architecture-towers.js'
import {cathedralShell} from './architecture-cathedral-shell.js'
// Shared by the walking model and the skyline worker. Only paint triangles
// and beams are needed in the distance. All dimensions are regional metres.
import {stadiumBarrier,stadiumGround,stadiumSignature} from './architecture-stadium.js'
import {museumCrown,museumCourt} from './architecture-portico.js'
const tau=2*Math.PI
function spine(b,x,z,base,angle,sides,series){
  const ring=(step,j)=>{
    const [y,r]=step
    return [x+Math.cos(angle-tau*j/sides)*r,base+y,z+Math.sin(angle-tau*j/sides)*r]
  }
  for(let k=1;k<series.length;k++){
    const a=series[k-1],c=series[k]
    for(let j=0;j<sides;j++){
      b.face('paint',c[2],ring(a,j),ring(a,j+1),ring(c,j+1),c[1]>0?ring(c,j):null)
    }
  }
}

export const obeliskSite={x:2875.7,z:4873.7,yaw:Math.PI-.058}
// One source of truth for the monument's walkable survey boundary, stair
// treads and parapets. These are in absolute regional coordinates.
const stairHeight=180.8
const stairDepth=.354
export function steps(side){
  return {x:side*5.374,w:3.115,h:side>0?.923:.302,n:side>0?6:2,d:stairDepth}
}
const courtOutline=[
  [2867.2,4872.7],[2868.8,4872.8],[2868,4881.6],[2868.2,4884],[2869.2,4886.1],
  [2870,4886.9],[2871.5,4888],[2873.7,4888.7],[2876,4888.6],[2877.7,4887.9],
  [2879.5,4886.5],[2880.7,4884.5],[2881.1,4882.8],[2883,4882.8],[2883.4,4873.8],
  [2884.5,4873.9],[2885.1,4859.2],[2868.5,4858.6]
]
const retaining=courtOutline.map(([x,z],i)=>{
  const [u,v]=courtOutline[(i+1)%courtOutline.length]
  const w=Math.hypot(u-x,v-z)
  return {x:(x+u)*.5,z:(z+v)*.5,c:(u-x)/w,s:(z-v)/w,half:w*.5}
})
function insideCourt(x,z){
  let inside=false
  let [u,v]=courtOutline.at(-1)
  for(const [a,b] of courtOutline){
    if((v>z)!==(b>z)&&x<(u-a)*(z-b)/(v-b)+a)inside=!inside
    u=a;v=b
  }
  return inside
}
export function court(x,z,prior=null){
  if(z>16000&&z<16900){
    const floor=airportFloor(x,z,prior)
    if(floor!=null)return floor
  }
  if(x> -2432&&x< -2360&&z> -8368&&z< -8284)return mallFloor(x,z)
  if(x>463&&x<553&&z> -1907&&z< -1821)return gantryLevel(x,z,prior)
  if(x>1495&&x<1658&&z< -1481&&z> -1812)return terminalFloor(x,z)
  if(x>=-226&&x<=-170&&z>=-3350&&z<=-3339)return wharfPlatform(x,z)
  if(x> -583&&x< -411&&z>1941&&z<2091)return stadiumGround(x,z)
  if(x>2444&&x<2516&&z>367&&z<436)return museumCourt(x,z)
  if(x<2867||x>2886||z<4855.8||z>4888.8)return null
  if(insideCourt(x,z))return stairHeight
  const e=retaining[16]
  const u=(x-e.x)*e.c-(z-e.z)*e.s
  const v=(x-e.x)*e.s+(z-e.z)*e.c
  const {x:centre,w,h,n,d}=steps(Math.sign(u))
  if(Math.abs(u-centre)>w*.5||v<0||v>=n*d)return null
  return stairHeight-Math.floor(v/d)*h/n
}
export function blockedCourt(x,z,r=.25){
  if(x>2132&&x<2176&&z> -812&&z< -790&&tiroBarrier(x,z,r))return true
  if(z>15900&&z<18000&&airportBlocked(x,z,r))return true
  if(x>1493&&x<1591&&z> -1607&&z< -1499&&innerBlocked(x,z))return true
  if(x>1575&&x<1663&&z> -1807&&z< -1602)return queensBlocked(x,z)
  if(x> -2432&&x< -2360&&z> -8368&&z< -8284)return mallBarrier(x,z,r)
  if(x>550&&x<588&&z> -1858&&z< -1815)return tankBarrier(x,z,r)
  if(x>251&&x<330&&z> -1767&&z< -1714)return liftWheels(x,z,r)
  if(x>=-226&&x<=-170&&z>=-3350&&z<=-3339)return wharfRail(x,z,r)
  if(x> -652&&x< -342&&z>1870&&z<2170)return stadiumBarrier(x,z,r)
  if(x<2866-r||x>2886+r||z<4857.8-r||z>4889+r)return false
  if(Math.hypot(x-obeliskSite.x,z-obeliskSite.z)<4.75+r)return true
  for(const e of retaining){
    const u=Math.abs((x-e.x)*e.c-(z-e.z)*e.s)
    const v=(x-e.x)*e.s+(z-e.z)*e.c
    if(u>e.half+r||v>r+.067||v<-.473-r)continue
    if(e.z>4859.5||Math.abs(u-5.374)>1.523-r)return true
  }
  return false
}
function obelisk(b,base){
  // 30.8 m monument with a 7.6 m rusticated plinth. The survey resolves
  // the terrace as a small building and loses the tall slender shaft.
  const {x,z,yaw}=obeliskSite
  const stone=0x70716f,cap=0x8a8982
  spine(b,x,z,base+.9,Math.PI*.25-yaw,4,[
    [-.33,4.837],[.44,4.837,stone],[.72,4.411,cap],
    [5.827,3.572,stone],[5.827,3.861,0x434344],[6.317,3.861,stone],
    [6.584,3.587,0x757674],[6.584,3.24,cap],[6.987,3.24,stone],
    [6.987,2.91,0x555657],[7.431,2.91,0x73736f],[7.6,2.475,cap],
    [29.45,1.295,0xc9c6bd],[29.525,1.328,0x727b7e],[30.8,0,0xc4c9c9]
  ])
}
export function signature(b,mark,base,rings=[],detail=false){
  if(!mark)return
  const {special}=mark
  if(special==='patrick'||special==='trinity'||special==='mary')cathedralShell(b,special,base,detail)
  if(special==='obelisk')obelisk(b,base)
  if(special==='stadium')stadiumSignature(b,base)
  if(special==='museum')museumCrown(b,base,detail)
  towerSignature(b,mark,base)
  if(special==='town'){
    spine(b,1220.4,-429.7,base,1.33,4,[
      [20.9,5.65],[29.4,5.65,0xd4cfbf],[29.4,6.21,0x837d72],[30.12,6.21,0xc9bfa6],
      [30.12,5.24,0xa49a87],[37.4,5.24,0xe0dbc7],[37.87,5.94,0xb8b09d],
      [38.9,5.92,0xd6ceb8],[38.9,4.61,0x857d6c],[40.51,4.61,0xbab09b],[44.94,0,0x727974]
    ])
  }
}
