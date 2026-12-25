import {spencer} from './architecture-spencer-plan.js'
import {sentinel} from './architecture-takapuna-plan.js'
import {gardens} from './architecture-kowhai-plan.js'
// These elevations have their own door and approach plans. Use the
// same complete signed record for the inspector and the lobby planner.
import {domusPlan} from './architecture-domus-plan.js'
import {nathanPlan} from './architecture-nathan-plan.js'
import {loxley} from './architecture-loxley-plan.js'
import {northbridge} from './architecture-northbridge-plan.js'

export function surveyedApartment(r,s){
  if(r[6]!==3||!s)return
  if(s.i===1&&s.j===-7&&(sentinel.unit(r)||spencer.unit(r)))return r[9]
  if(r[0]>=0)return
  if(s.j===0){
    if(s.i===-1&&domusPlan(r)||s.i===2&&nathanPlan(r))return r[9]
    return
  }
  if(s.j!==-6)return
  if(s.i===0&&(northbridge.unit(r)||gardens.unit(r)))return r[9]
  if(s.i===1){
    const unit=loxley.unit(r)
    if(!unit)return
    if(!unit.parent)return r[9]
    const main=s.b?.find(p=>p[0]===unit.parent&&loxley.unit(p))
    if(main)return main[9]+' (south wing)'
  }
}
