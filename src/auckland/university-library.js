import {libraryAxes,campusFrame,campusLocal} from './university-library-kit.js'
import {generalLibrary,libraryLobby,lobbyFloor,lobbyBlocked} from './university-library-general.js'
export {libraryMaterials} from './university-library-pane.js'

import {generalId as library,commonsId,commonsAxes} from './university-library-plan.js'
import {studentUnion} from './university-library-union.js'
import {studentQuad} from './university-library-quad.js'
import {kateEdger} from './university-library-edger.js'
import {ausaHouse} from './university-library-ausa.js'
import {commonsBlocked,commonsFloor} from './university-library-access.js'

const nearCommons=(x,z)=>x>1652&&x<1799&&z> -547&&z< -425
const nearLibrary=(x,z)=>x>1691&&x<1785&&z> -611&&z< -531
// Kiosks are supplied by streetscape-campus-quad including the serving
// ledges, fitted corners and the corresponding pedestrian obstacles.
const courtStall=id=>id===-1088704331||id===-1088704332

export function libraryBuilding(b,m){
  if(courtStall(m.id))return true
  if(m.id===library){
    generalLibrary(campusFrame(b,libraryAxes))
    return true
  }
  if(m.id===commonsId){
    const k=campusFrame(b,commonsAxes)
    studentUnion(k)
    studentQuad(k)
    kateEdger(k)
    ausaHouse(k)
    return true
  }
  return false
}
function occupied(u,v,r){
  if(libraryLobby(u,v))return lobbyBlocked(u,v,r)
  return u> -15.114-r&&u<25.311+r&&v> -29.81-r&&v<11.786+r||
    u>20.91-r&&u<46.413+r&&v> -43.659-r&&v< -29.03+r||
    u>24.297-r&&u<59.061+r&&v> -30.956-r&&v< -.31+r||
    u>20.871-r&&u<37.402+r&&v>= -.479-r&&v<3.257+r||
    u>26.704-r&&u<33.598+r&&v>=3.007-r&&v<4.781+r
}
export function libraryArcade(id,x,z,r=.218){
  if(courtStall(id))return true
  if(id===commonsId)return !commonsBlocked(...campusLocal(commonsAxes,x,z),r,42.645)
  if(id===library)return !occupied(...campusLocal(libraryAxes,x,z),r)
  return false
}
export function libraryFloor(x,z,current){
  if(nearLibrary(x,z)){
    const h=lobbyFloor(...campusLocal(libraryAxes,x,z))
    if(h!=null)return h
  }
  if(nearCommons(x,z))return commonsFloor(...campusLocal(commonsAxes,x,z),current)
  return null
}
export function libraryBlocked(x,z,r=.218,current=null){
  if(nearCommons(x,z)&&commonsBlocked(...campusLocal(commonsAxes,x,z),r,current))return true
  if(nearLibrary(x,z))return occupied(...campusLocal(libraryAxes,x,z),r)
  return false
}
