// Shared City Campus plan. Building offsets are metres on NZTM 2000 and
// thresholds are absolute NZVD elevations. Ordinary off-campus queries
// return before consulting any of the individual steps or arcades.
import {scienceBuilding,scienceArcade,scienceFloor,scienceBlocked,scienceMaterials} from './university-science.js'
import {libraryBuilding,libraryArcade,libraryFloor,libraryBlocked,libraryMaterials} from './university-library.js'
import {clockBuilding,clockArcade,clockFloor,clockBlocked,clockMaterials} from './university-clock.js'
import {princesBuilding,princesArcade,princesFloor} from './university-princes.js'
import {nathanBuilding,nathanArcade,nathanFloor,nathanBlocked} from './university-nathan.js'
import {campusBuilding,campusArcade,businessFloor,businessBlocked,businessMaterials} from './university-campus.js'
import {campusFloor,campusBlocked} from './university-levels.js'
import {hallBuilding} from './university-hall.js'
import {whitakerFloor,whitakerBlocked} from './architecture-whitaker-plan.js'

const onCampus=(x,z)=>x>=1190&&x<=2460&&z>=-1160&&z<=240

export function universityBuilding(b,m){
  return onCampus(m.x,m.z)&&(
    clockBuilding(b,m)||nathanBuilding(b,m)||princesBuilding(b,m)||hallBuilding(b,m)||
    libraryBuilding(b,m)||scienceBuilding(b,m)||campusBuilding(b,m))
}
export function universityArcade(id,x,z,r){
  return onCampus(x,z)&&(
    clockArcade(id,x,z,r)||nathanArcade(id,x,z,r)||princesArcade(id,x,z,r)||
    libraryArcade(id,x,z,r)||scienceArcade(id,x,z,r)||campusArcade(id,x,z,r))
}
export function universityFloor(x,z,current){
  if(!onCampus(x,z))return null
  if(x>1411&&x<1495&&z>74&&z<160)return whitakerFloor(x,z)
  return clockFloor(x,z,current)??nathanFloor(x,z)??princesFloor(x,z)??libraryFloor(x,z,current)??scienceFloor(x,z,current)??
    businessFloor(x,z,current)??campusFloor(x,z,current)
}
export function universityBlocked(x,z,r=.218,current=null){
  if(x>1411&&x<1495&&z>74&&z<160)return whitakerBlocked(x,z,r)
  return onCampus(x,z)&&(
    clockBlocked(x,z,r)||nathanBlocked(x,z,r)||libraryBlocked(x,z,r,current)||scienceBlocked(x,z,r)||
    businessBlocked(x,z,r,current)||campusBlocked(x,z,r,current))
}
export function universityMaterials(mat){
  clockMaterials(mat)
  libraryMaterials(mat)
  scienceMaterials(mat)
  businessMaterials(mat)
}
