import {devonWharf} from './ferry-devon.js'

// The long Devonport shell includes the gates and west boarding
// canopy. In the height survey the latter also appears as a separate
// small solid building, and the entrance as a detached roof.
const devon=new Set([3802844,-827785916,-167250810367])
export function ferryBuilding(b,m){
  if(!devon.has(m.id))return false
  if(m.id===3802844)devonWharf(b)
  return true
}
export function ferryArcade(id){
  return devon.has(id)
}
