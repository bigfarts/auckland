import {stations,localPoint} from './station-index.js'
import {interchange} from './station-transfer.js'
import {flights} from './station-crossings.js'

// MIT Manukau campus. The two platforms, paid concourse, Davies Avenue
// lobby and raised atrium occupy three levels of the same plan. The
// ticket line follows the escalator axis at an angle to both streets.
export const manukau=stations.get('Manukau')[0]
export const trainHall=23.137,stationLobby=29.192,mitAtrium=30.281
export const stairAngle=43.81*Math.PI/180,stairLength=11.687
const tx=Math.cos(stairAngle),tz=-Math.sin(stairAngle)
export function stairPoint(d,z,y){
  const p=[101.219+d*tx-z*tz,1.461+d*tz+z*tx]
  if(y!=null)p.push(y)
  return p
}
const half=5.041
const a=stairPoint(0,-half),b=stairPoint(0,half)
const endA=stairPoint(stairLength,-half),endB=stairPoint(stairLength,half)
const left=stairPoint(-4.892,-half),right=stairPoint(-4.892,half)
const shoulder=[99.218,-9.13],join=[99.218,-20.648]
const top=[99.774,16.225],step=[right[0]+2.06,right[1]],toe=[top[0]+2.06,top[1]]
// A wall is present unless that edge meets an opening. Shared vertices
// keep the otherwise irregular stairwell out of the upper floor meshes.
function room(y,ring,open){
  return {y,ring,open:new Set(open)}
}
export const terminal=room(trainHall,[
  [88.08,-2.339],[94.797,-2.339],a,b,[103.414,12.824],[100.314,14.657],
  [88.08,14.657],[88.08,9.448],[88.08,2.879]
],[2,6,8])
export const lobby=room(stationLobby,[
  join,[110.176,-20.648],[116.441,-20.648],[129.69,-20.648],
  [126.963,-6.119],[125.914,-.614],[123.446,12.452],[108.647,9.71],[107.229,17.223],
  toe,step,right,b,endB,endA,a,shoulder
],[1,4,9,13])
export const atrium=room(mitAtrium,[
  [56.971,-23.427],[99.218,-23.427],join,shoulder,a,left,right,top,
  [97.714,27.752],[56.971,27.752],[56.971,9.444],[56.971,1.236]
],[6,10])
export const campusRooms=[terminal,lobby,atrium]

function status(room,u,v){
  const {ring,open}=room
  let inside=false,wall=false
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[r,b]=ring[(i+1)%ring.length]
    if((z>v)!==(b>v)&&u<x+(r-x)*(v-z)/(b-z))inside=!inside
    if(open.has(i))continue
    const dx=r-x,dz=b-z
    const t=Math.min(1,Math.max(0,((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz)))
    if((u-x-t*dx)**2+(v-z-t*dz)**2<.047)wall=true
  }
  return {inside,wall}
}
function fittings(q,u,v){
  if(q===terminal){
    const d=(u-101.219)*tx+(v-1.461)*tz
    const w=(v-1.461)*tx-(u-101.219)*tz
    if(Math.abs(d+5.86)<.952&&Math.abs(w)<3.899&&Math.abs(w-Math.round(w/1.036-.5)*1.036-.518)<.284)return true
    return d> -4.76&&d<-.93&&w< -4.971
  }
  if(q===atrium)return (
    u>77.092&&u<93.97&&(v< -7.931||v>19.067)||
    u<74.176&&v>19.416||u<66.227&&v< -12.163)
  return u>108.321&&u<120.911&&v>8.146+.187*(u-108.321)
}
export function campusAt(x,z,prior){
  if(Math.abs(x-manukau.x)>181||Math.abs(z-manukau.z)>123)return null
  const [u,v]=localPoint(manukau,x,z)
  if(u<56.613||u>130.012||v< -23.821||v>28.073)return null
  let blocked=false
  for(const q of campusRooms){
    if(prior!=null&&Math.abs(prior-q.y)>1.217)continue
    const {inside,wall}=status(q,u,v)
    if(inside)return {y:q.y,blocked:wall||fittings(q,u,v)}
    blocked||=wall
  }
  // Solid volumes on both sides of the shared education concourse.
  if((prior==null||prior>27.16)&&(u>57.066&&u<94.122&&v>27.631||
    u>99.13&&u<122.264&&v>16.45))blocked=true
  return blocked?{blocked:true}:null
}
export function mitAccess(connect){
  const site=interchange(connect,'Manukau')
  const {end,walk,steps,escalators,floor}=site
  const open={l:true,r:true,a:true,b:true}
  const axes=[[-3.48,2.492],[0,4.249],[3.48,2.492]]
  for(const [z,w] of axes){
    const base=stairPoint(0,z,trainHall),head=stairPoint(stairLength,z,stationLobby)
    const add=z===0?escalators:steps
    add(base,head,w,{indoor:true})
  }
  const middle=(a,b,h)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5,h]
  steps(middle(right,top,mitAtrium),middle(step,toe,stationLobby),top[1]-right[1],
    {miter:[(top[0]-right[0])/(top[1]-right[1]),(top[0]-right[0])/(top[1]-right[1])],indoor:true})
  // Link to Davies Avenue, Manukau Station Road and the path over the
  // western trench. Carry the lobby slab to the outer door thresholds.
  const outer={rails:0,exit:1}
  walk([113.314,-20.572,stationLobby],[113.316,-27.947,28.824],6.192,outer)
  walk([126.369,-3.343,stationLobby],[131.833,-2.291,28.829],5.457,outer)
  walk([57.033,5.332,mitAtrium],[51.83,5.328,30.103],8.104,outer)
  const landing=27.931
  // Exit-only stairs at the western service crossing.
  floor(-56.989,-45.539,-3.946,15.981,landing,open)
  flights(site,end(-73.127,-1.336),[-56.914,-1.064,landing],2.229,3)
  flights(site,end(-73.161,1.188,1),[-56.924,13.491,landing],2.214,3)
  walk([-54.713,-3.873,landing],[-54.795,-7.204,27.74],2.778,outer)
  walk([-54.837,15.861,landing],[-54.894,18.356,27.603],2.764,outer)
}
