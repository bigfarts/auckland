import {shipHull} from './freighter-hull.js'
import {accommodation} from './freighter-house.js'
import {bulk,deckCargo,deckCranes} from './freighter-holds.js'
export {ships} from './freighter-plan.js'

export function freighter(b,m){
  b.at(m.x,0,m.z,-m.a,()=>{
    shipHull(b,m)
    accommodation(b,m)
    if(m.hold===2)bulk(b,m)
    else deckCargo(b,m)
    deckCranes(b,m)
  })
}
