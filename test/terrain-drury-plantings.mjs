// Run with node test/terrain-drury-plantings.mjs. Compare the live
// instances, contact elevations and the actual mast and parking plans.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {within} from '../src/auckland/world.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {parkingDistance,stripAt,stripsIn} from '../src/auckland/vegetation-parking-strips.js'
import {stationReturn} from '../src/auckland/vegetation-platforms.js'
import {druryMasts,druryLotAt} from '../src/auckland/station-drury-bays.js'

const {world,area}=district()
area(17588,27848,260)
const block=new District(world,17485,27760,210,0,1)
const s=druryLotAt(block)
const inside=(x,z)=>within(s.a[34][2],x-s.x,z-s.z,.1)
const strips=[...stripsIn(block)]
assert.equal(strips.length,6)
const poles=druryMasts()
const seen=new Set()
let first,former=0,shrubs=0,gap=Infinity
for(const t of world.trees(block.cx,block.cz,138)){
  if(!stationReturn(t,block))continue
  assert(inside(t.x,t.z))
  // A fresh survey or an explicit measured stem must take precedence.
  assert(!stationReturn({...t,h:t.h+.11},block))
  assert(!stationReturn({...t,tagged:true},block))
  assert(!stationReturn(t,{...block,region:{near:()=>[]}}))
  former++
}
assert.equal(former,9)
for(const level of [0,1]){
  const trees=[]
  for(let i=291;i<=294;i++)for(let j=463;j<=465;j++){
    const b=new District(world,60*i,60*j,60,level,1)
    const site=new PlantingSite(b)
    treesIn(b)
    for(const t of b.crowns){
      const x=t.x+b.ox,z=t.z+b.oz
      if(!inside(x,z))continue
      const p=stripAt(x,z,0)
      assert(p,'Obstruction in aisle '+[x,z])
      seen.add(p.key)
      const d=-parkingDistance(p,x,z),sapling=t.h>2.5
      const radius=sapling?.12:1.247*Math.max(t.rx,t.rz)
      assert(d>radius+.143,'Overhang beyond rim')
      const root=site.elevation(x,z)+(sapling?.074:.071)
      assert(Math.abs(root-t.y)<.001,'Loose ground contact')
      for(const m of poles)gap=Math.min(gap,Math.hypot(x-m.x,z-m.z)-radius)
      if(sapling)trees.push([t.key,x,z])
      else if(!level)shrubs++
    }
  }
  if(!level)first=trees
  else assert.deepEqual(trees,first,'Tree movement at the detail handoff')
}
assert.equal(seen.size,6)
assert.equal(first.length,8)
assert(shrubs>362&&gap>.64)
console.log('Drury planted medians',{former,trees:first.length,shrubs,lightClearance:gap})
