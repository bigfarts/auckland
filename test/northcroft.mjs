// Walk both sides of each canopy and the open path beside the shops.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {walkingProbe} from './open-paving-probes.mjs'
import {sentinel} from '../src/auckland/architecture-takapuna-plan.js'
import {northcroftPlants} from '../src/auckland/architecture-northcroft.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {nearSegment} from '../src/auckland/world.js'

const {world,get,area}=district(),s=get('1_-7')
const probe=walkingProbe(world,area)
for(const row of [
  [[20,20],[20,9],[20,-12],[18,-22],[17,-47],[17,-52]],
  [[22.66,20],[22.66,7],[22.66,-12],[19.95,-22],[19.95,-42],[18,-52]],
  [[28.29,20],[28.07,7],[27.51,-12],[27.37,-21.8],[24.84,-25.72],[24.84,-42],[25,-52]]
]){
  const path=row.flatMap(q=>sentinel.point(...q)).map((x,i)=>Math.round((x-(i%2?s.z:s.x))*20))
  probe.fullRoute(s,{0:625058995,7:path})
}
const stats=probe.stats()
assert(stats.probes>=2800&&stats.metres>216&&stats.maxStep<.048)
const b=new District(world,1994,-7493,115,0,2)
const panels=boundaryRuns(b)
for(let u=16.1;u<31.5;u+=.104)for(let v=18;v<21;v+=.101){
  const [x,z]=sentinel.point(u,v)
  assert(!panels.some(q=>nearSegment(x,z,q.ax,q.az,q.bx,q.bz)<.21**2))
}
let planters=0,bushes=0
northcroftPlants(b,(b,p,y,form,h)=>{
  assert(y>b.ground(...p)-.02)
  if(form==='hedge'){
    assert(Math.abs(y+h-18.78)<.1)
    planters++
  }else bushes++
})
assert.equal(planters,27)
assert(bushes>21)
console.log({...stats,planters,bushes})
