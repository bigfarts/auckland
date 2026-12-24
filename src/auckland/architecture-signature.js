import {obeliskSite,shaftSite,shaftRadius,summitFloor,summitWall} from './maungakiekie-plan.js'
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
import {museumCrown} from './architecture-portico.js'
import {monumentFloor,monumentBlocked} from './monument-sites.js'
import {nearMemorial,museumCourt,memorialBarrier} from './architecture-memorial-plan.js'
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

export {obeliskSite}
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
  if(nearMemorial(x,z))return museumCourt(x,z)
  return monumentFloor(x,z)??summitFloor(x,z)
}
export function blockedCourt(x,z,r=.25){
  if(nearMemorial(x,z))return memorialBarrier(x,z,r)
  if(x>2132&&x<2176&&z> -812&&z< -790&&tiroBarrier(x,z,r))return true
  if(z>15900&&z<18000&&airportBlocked(x,z,r))return true
  if(x>1493&&x<1591&&z> -1607&&z< -1499&&innerBlocked(x,z))return true
  if(x>1575&&x<1663&&z> -1807&&z< -1602)return queensBlocked(x,z)
  if(x> -2432&&x< -2360&&z> -8368&&z< -8284)return mallBarrier(x,z,r)
  if(x>550&&x<588&&z> -1858&&z< -1815)return tankBarrier(x,z,r)
  if(x>251&&x<330&&z> -1767&&z< -1714)return liftWheels(x,z,r)
  if(x>=-226&&x<=-170&&z>=-3350&&z<=-3339)return wharfRail(x,z,r)
  if(x> -652&&x< -342&&z>1870&&z<2170)return stadiumBarrier(x,z,r)
  return monumentBlocked(x,z,r)||summitWall(x,z,r)
}
function obelisk(b){
  // Coromandel stone meets a steeper steel cap. The 2024 point returns
  // constrain width and inclination in the same frame as the walk.
  const {x,z,yaw,top}=shaftSite
  const courses=[
    [-.241,2.807],[.367,2.724,0x626259],[.665,2.461,0x746e66],
    [1.253,2.433,0x534e4a],[1.583,2.164,0x514f4b],[2.15,2.091,0x463f3b],
    [4.237,1.981,0x423f3b],[4.253,2.327,0x393634],[4.631,2.302,0x57534b],
    [4.697,2.035,0x3f3d39],[5.299,1.991,0x53514b],[5.416,1.878,0x686359],
    [5.948,1.804,0x55524e],[6.012,1.572,0x555351],[6.193,1.569,0x595955],
    [6.213,1.409,0x373738],[6.661,1.398,0x565455],
    [6.692,shaftRadius(6.692),0x5b574f],[27.526,shaftRadius(27.526),0xbdb9ac],
    [27.579,.898,0x707574],[30.8,0,0xc7cece]
  ]
  spine(b,x,z,top,Math.PI*.25-yaw,4,courses.map(([y,w,col])=>[y,w*Math.SQRT2,col]))
}
export function signature(b,mark,base,rings=[],detail=false){
  if(!mark)return
  const {special}=mark
  if(special==='patrick'||special==='trinity'||special==='mary')cathedralShell(b,special,base,detail)
  if(special==='obelisk')obelisk(b)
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
