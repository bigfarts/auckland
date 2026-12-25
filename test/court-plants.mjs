// Sparse residential bank samples may be several metres from a seed.
// Inspect actual root positions, leaving surveyed vegetation and pots alone.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {within} from '../src/auckland/world-math.js'
import {rebuiltCourts} from '../src/auckland/streetscape-house-courts.js'

const {world,get,area}=district()
const controls=[
  ['9_5',-1149286844,11051.481,6405.815],
  ['9_10',-1363962903,10835.110,12989.073],
  ['-8_-2',-1393511299,-8665.789,-2301.320],
  ['-9_5',-1335865399,-9737.720,6519.627],
  ['7_11',-1181043882,8762.462,14183.309],
  ['10_16',-1124028450,12869.014,19620.571]
]
let nearby=0
for(const [key,id,x,z] of controls){
  const s=get(key)
  area(x,z,184)
  const courts=rebuiltCourts(s).filter(q=>q.id===id)
  assert(courts.some(q=>within(q.p,x-s.x,z-s.z)),id)
  for(const [size,level] of [[60,0],[120,1]]){
    const b=new District(world,Math.floor(x/size)*size,Math.floor(z/size)*size,size,level,2)
    treesIn(b)
    for(const t of b.crowns){
      if(t.vessel)assert(!courts.some(q=>within(q.p,t.x+b.ox-s.x,t.z+b.oz-s.z)),id)
      if(!['shrub','sedge','flax','scrub','toetoe'].includes(t.form))continue
      if(t.balcony||t.deck)continue
      const u=t.x+b.ox,v=t.z+b.oz
      assert(!courts.some(q=>within(q.p,u-s.x,v-s.z)),id+' '+t.form)
      if(Math.hypot(x-u,z-v)<25)nearby++
    }
  }
}
assert(nearby>0)
console.log({sites:controls.length,nearby})
