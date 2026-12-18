import {devonWharf} from './ferry-devon.js'
import {matiWharf} from './ferry-matiatia.js'
import {landingShelter} from './ferry-shelter.js'
import {outerShelters} from './ferry-shelter-plan.js'

// The long Devonport shell includes the gates and west boarding
// canopy. In the height survey the latter also appears as a separate
// small solid building, and the entrance as a detached roof.
const devon=new Set([3802844,-827785916,-167250810367])
const mati=new Set([4259716,-1210231728,-1210231729,-1210231752])
export function ferryBuilding(b,m){
  if(mati.has(m.id)){
    if(m.id===4259716)matiWharf(b)
    return true
  }
  if(!devon.has(m.id))return landingShelter(b,m.id)
  if(m.id===3802844)devonWharf(b)
  return true
}
export function ferryArcade(id){
  return devon.has(id)||mati.has(id)||outerShelters.has(id)
}
