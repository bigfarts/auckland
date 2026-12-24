import {home,toVilla} from './archive.js'
import {campusWash} from './night-lamps-campus-wash.js'
import {theatreWash} from './night-lamps-capitol.js'
import {freyWash} from './night-lamps-frey-wash.js'
import {ocWash} from './night-lamps-oconnell.js'
import {portico} from './architecture-portico.js'
import {memorialPoint,memorialFrame,monumentV} from './architecture-memorial-plan.js'
import {clockLights,ferryHouse,ferryTower,facadeOf,toHarbour} from './quay-clock.js'

// A small set of oriented light volumes. Profile each installation in
// the local coordinates used to build its masonry, including the steps.
// Surface position comes from the actual camera depth, so an intervening
// building, visitor or tree outside the narrow cast never receives light.
export function washSites(){
  const sites=[]
  function site(x,z,y,yaw,kind,width,height,depth){
    const [a,b]=toVilla(x,z)
    const angle=yaw-home.angle
    sites.push(a,y-home.alt,b,height,Math.sin(angle),Math.cos(angle),kind,width,depth)
  }
  const {x,z,yaw}=portico
  site(x,z,77.41,yaw,0,87.2,25.74,12.58)
  site(...memorialPoint(0,19.11),74.58,memorialFrame[3],1,36.91,2.83,7.4)
  site(...memorialPoint(0,monumentV),74.28,memorialFrame[3],2,8.61,10.68,9.38)
  site(...memorialPoint(0,58.63),72.966,memorialFrame[3],6,11.2,1.95,9.521)
  site(ferryTower.x,ferryTower.z,ferryTower.y+21.93,-ferryTower.angle,7,10.94,21.04,10.94)
  for(const [east,south,level,normal] of clockLights)site(east,south,level,normal,3,4.72,6.99,7.36)
  for(let i=0;i<4;i++){
    const side=facadeOf(ferryHouse,i)
    const {width,depth}=ferryHouse
    const [east,south]=toHarbour(side,0,.5*(i%2?width:depth))
    site(east,south,ferryHouse.y-.22,-side.angle,i%2?5:4,(i%2?depth:width)+.48,24.42,9.37)
  }
  campusWash(site)
  theatreWash(site)
  freyWash(site)
  ocWash(site)
  return new Float32Array(sites)
}
