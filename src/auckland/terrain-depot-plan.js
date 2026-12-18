// City Works Depot, NZVD2016. The two public routes from Cook Street
// share a 4.8–5.1 m rise. LAS returns and OSM 885744517 show the
// southern intermediate landing. At the north end, 885744522 and
// 1085497990 share a footprint. Preserve each turn as a separate level.
import {cook} from './terrain-parking.js'

export const depotNear=(x,z,r=0)=>x>675-r&&x<749+r&&z> -810-r&&z< -648+r

export const south={
  u:6.503,half:.791,low:13.131,high:17.945,
  first:20.836,landing:24.583,resume:25.692,last:29.438,back:31.214,count:14
}
export const tower={
  u:8.184,v:156.816,r:2.124,pole:.304,
  low:12.872,high:17.948,first:Math.PI+.394,last:Math.PI*3.5,count:30,
  near:154.736,far:156.49,sill:11.058
}
// The concrete roof over the projecting stair lobby is level with
// the upper car park. Its western edge stands outside the wall line.
export const lobby={front:4.591,back:8.211,start:31.214,end:37.647}
export const deckBoxes=[32.734,35.292,38.74,46.323,48.132,55.23,57.2]
  .map(v=>[9.87+(v-33)*.024,v,1.196,1.254])
deckBoxes.push([12.18,153.83,1.757,1.051],[12.072,157.17,1.575,.978])
const tau=2*Math.PI
const unit=x=>Math.max(0,Math.min(1,x))
export function southHeight(v){
  const {low,high,first,landing,resume,last}=south
  return low+(high-low)*.5*(unit((v-first)/(landing-first))+unit((v-resume)/(last-resume)))
}
export function spiralHeight(angle){
  const {first,last,low,high}=tower
  return low+(high-low)*unit((angle-first)/(last-first))
}

// Enter on the west, climbing through one and a quarter turns. The
// low door and the last few treads overlap in plan. A map jump without
// a previous foot elevation favours the open deck, as on road bridges.
function spiral(u,v,h){
  const {u:a,v:b,r,near,far,high,low,first,last,sill}=tower
  if(u>=a&&u<=sill&&v>=near&&v<=far&&(h==null||h>high-1.31))return high
  const x=u-a,z=v-b,d=Math.hypot(x,z)
  if(d>r||d<tower.pole)return
  const angle=Math.atan2(z,x)
  const top=angle<0?angle+2*tau:angle+tau
  if(top<=last&&top>=first+tau&&(h==null||h>high-2.432))return spiralHeight(top)
  const t=top>=first+tau?top-tau:top
  if(x<0&&v>155.462&&v<157.33&&h!=null&&h<low+.85&&t>tau*1.39)return low
  return spiralHeight(t)
}
export function depotFloor(x,z,h){
  if(!depotNear(x,z))return
  const u=cook.along(x,z),v=cook.left(x,z)
  if(v>=lobby.start&&v<=lobby.end&&u>=lobby.front&&u<=lobby.back)return south.high
  if(v>=south.first&&v<=south.back&&u>=south.u-south.half&&u<=(v<south.last?south.u+south.half:8.129))
    return southHeight(v)
  if(v>=154.51&&v<=159.1)return spiral(u,v,h)
}

// The spiral cage has two narrow openings cut at different elevations.
// Do not treat the upper passage as an opening in the lower guard.
export function depotBlocked(x,z,h){
  if(!depotNear(x,z))return false
  const u=cook.along(x,z),v=cook.left(x,z)
  if(v>lobby.start-.192&&v<lobby.end+.171&&u>lobby.front-.198&&u<8.162){
    if(h!=null&&h<south.high-1.37)return true
    if(u<lobby.front+.252||v>lobby.end-.238||v<lobby.start+.27&&u<south.u-south.half+.216)return true
  }
  if(v>south.first-.153&&v<south.back&&u>south.u-south.half-.156&&u<8.011){
    if(u<south.u-south.half+.236)return true
    if(v<south.last+.203&&u>south.u+south.half-.228)return true
  }
  if(v<154.21||v>159.427)return false
  const {r,u:a,v:b,low,high,near,far}=tower
  const d=Math.hypot(u-a,v-b)
  if(d<tower.pole+.274)return true
  const entry=(h==null||h<low+.952)&&u<a&&v>155.758&&v<157.234
  const exit=(h==null||h>high-.874)&&u>a&&v>near+.248&&v<far-.244
  if(!entry&&!exit&&d>r-.296&&d<r+.22)return true
  if((h==null||h>high-.824)&&u>a-.154&&u<10.96&&
    (Math.abs(v-near)<.231||Math.abs(v-far)<.231))return true
  return false
}
