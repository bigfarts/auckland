import {symondsRoof} from './terrain-wellesley-cut.js'
import {houseBuilding,houseArcade,houseFloor,houseBlocked,houseMaterials} from './university-house.js'
import {glennBuilding,glennArcade,glennFloor,glennBlocked,glennMaterials} from './university-glenn.js'

export function campusBuilding(b,m){
  // These two roofs stand on the upper walkways of the Symonds Street
  // bridge. Their columns and glass are built with the deck.
  return symondsRoof(m.id)||houseBuilding(b,m)||glennBuilding(b,m)
}
export function campusArcade(id,x,z,r){
  return symondsRoof(id)||houseArcade(id,x,z,r)||glennArcade(id,x,z,r)
}
export function businessFloor(x,z,current){
  return houseFloor(x,z,current)??glennFloor(x,z,current)
}
export function businessBlocked(x,z,r,current){
  return houseBlocked(x,z,r,current)||glennBlocked(x,z,r,current)
}
export function businessMaterials(mat){
  houseMaterials(mat)
  glennMaterials(mat)
}
