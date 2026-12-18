// Old Government House, City Campus.
import {lawn,houseID,elevation} from './university-house-plan.js'
import {frontage} from './university-house-front.js'
import {stairs} from './university-house-porch.js'
import {ranges} from './university-house-roofs.js'
import {terrace} from './university-house-terrace.js'
export {houseFloor,houseArcade,houseBlocked} from './university-house-plan.js'
export {houseMaterials} from './university-house-cladding.js'

export function houseBuilding(b,m){
  if(lawn(m.id))return true
  if(m.id!==houseID)return false
  const f=elevation(b)
  ranges(f)
  frontage(f)
  stairs(f)
  terrace(f)
  return true
}
