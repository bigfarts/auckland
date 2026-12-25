// node test/architecture-landing-cover.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {wingRoof} from '../src/auckland/architecture-wing-roof.js'
import {landingCover} from '../src/auckland/architecture-wing-math.js'
import {edges,corners} from '../src/auckland/roofs.js'
import {storeySurvey} from '../src/auckland/architecture-stepped-plan.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {pathBounds} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'

// A corner of the hood clips one sloping shoulder, although the roof
// both at the opening and on the opposite half of the porch clears.
const base=[14,23,.8,.6]
const entry={e:{cx:14,cz:23,nx:-.6,nz:.8},l:-.8,r:.8,y:.3,room:2.7,depth:.7}
const poly=[[-1.5,.6],[1.5,.6],[1.5,-1.6],[-1.5,-1.6]]
const cover=landingCover(base,entry,.128)
assert(cover(poly,[3.7,-.38,.28]))
assert(!cover(poly,[3.9,-.38,.28]))
assert(!cover([[.5,-1.2],[1.5,-1.2],[1,-2]],[2,0,0]))
assert(!landingCover(base,{...entry,observed:{canopy:[0,1]}},.128))

const {get,world,area}=district()
const stats={doors:0,protected:0,probes:0}
for(const [key,id,protectedEntry] of [
  // The corner house now opens onto Toka Lane, clear of the hip.
  // The new entry on the setback behind the single garage is covered.
  ['-4_-23',-702157867390,false],['-4_-23',-702157850655,true],
  ['-4_-23',-702157856623,false],['-4_-23',-702157851838,false],
  ['0_3',3946201,true],
  ['-1_1',3952224,true],['11_11',-709709521766,false],
  ['12_11',-710209569593,false]
]){
  const s=get(key),r=s.b.find(q=>q[0]===id)
  const {x,z}=pathBounds(r[1],.1,s.x,s.z)
  area(x,z,150)
  const m=[...world.houses(x,z,3)].find(q=>q.r===r)
  const f=frontage({region:world},m),step=stepPlan(world,m,f)
  const {e,depth,canopy,room,l,r:right}=step
  for(const level of [0,1]){
    const district=()=>new District(world,x-.01,z-.01,.02,level,1)
    const expected=district(),actual=district()
    const roof=wingRoof(expected,storeySurvey(r),edges(corners(r[1],s)),0,'archIron',step)
    assert.equal(!!roof.sheltered,protectedEntry)
    homes(actual)
    assert.deepEqual([step.depth,step.canopy,step.room,step.l,step.r],[depth,canopy,room,l,right])
    assert(!world.blocked(f.door.x+e.nx*.38,f.door.z+e.nz*.38,.14))
    if(!protectedEntry)continue
    const plane=districtHeights([expected]),built=districtHeights([actual])
    for(let j=1;j<=9;j++)for(let k=2;k<=8;k++){
      const t=l+(right-l)*j/10,d=k*depth/8
      const a=e.cx+t*e.nz+d*e.nx,b=e.cz-t*e.nx+d*e.nz
      let high=-Infinity
      plane(a,b,(_,h)=>high=Math.max(h,high))
      if(!Number.isFinite(high))continue
      built(a,b,(kind,h)=>assert(h<high+.012,'Hood above roof '+[id,t,d,h,high,kind]))
      stats.probes++
    }
    stats.protected++
  }
  stats.doors++
}
assert(stats.probes>100)
console.log(stats)
