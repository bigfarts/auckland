// Roy Lippincott's Old Arts building and the clock above the crossing.
import {clockMaterials as dialMaterial} from './university-clock-dial.js'
import {glassMaterial} from './university-clock-window.js'
import {stoneMaterial} from './university-clock-stone.js'
import {ranges} from './university-ranges.js'
import {crown} from './university-crown.js'
import {vestibule} from './university-entrance.js'
import {clockArcade as portal,clockFloor as landing,clockBlocked as parapet} from './university-entrance.js'
import {eastWing,eastArcade,eastFloor,eastBlocked} from './university-clock-east.js'

export function clockArcade(id,x,z,r){
  return portal(id,x,z,r)||eastArcade(id,x,z,r)
}
export function clockFloor(x,z){
  return landing(x,z)??eastFloor(x,z)
}
export function clockBlocked(x,z,r){
  return parapet(x,z,r)||eastBlocked(x,z,r)
}

export function clockMaterials(mat){dialMaterial(mat);stoneMaterial(mat);glassMaterial(mat)}
export function clockBuilding(b,m){
 if(m.id!==3972948)return eastWing(b,m)
 ranges(b)
 vestibule(b)
 crown(b)
 return true
}
