// node test/vegetation-wide-paths.mjs
// A broad measured berm can put the house edge of the pavement beyond
// the old 3.92 m search. Exercise actual surveyed crowns on both sides
// of signed roads, near a sheet edge and through a road bend.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {PlantingSite,correctedTrees} from '../src/auckland/vegetation-sites.js'
import {extendedVerge,vergeLanes} from '../src/auckland/streetscape-verge.js'
import {treesIn} from '../src/auckland/forest.js'
import bermPaths from '../src/auckland/streetscape-berm-paths.js'

const {world,area}=district()
const block=(x,z,tier)=>new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,tier,1)
const gap=(x,z,l)=>Math.sqrt(nearSegment(x,z,l.ax,l.az,l.bx,l.bz))-l.half
for(const [side,cm,width] of bermPaths){
  if(cm+(width||169)*.5>392)assert(extendedVerge({id:Math.abs(side)}))
}
const roots=[
  [12734.5,19540.5,39382230],[12811.5,19729.5,39382230],[12899.5,19804.5,39382230],
  [15111.5,21175.5,45981212],[3837.5,13922.5,65596773],[6556.5,11729.5,36720964],
  [9597.5,15082.5,40723761],[9490.5,19200.5,39382634],[11155.5,11621.5,65614077]
]
let closest=Infinity
for(const [x,z,id] of roots){
  area(x,z,150)
  const source=[...world.trees(x,z,3)].find(t=>t.x===x&&t.z===z)
  const roads=[...world.segments(x,z,12)].filter(r=>r.id===id)
  const lanes=roads.flatMap(vergeLanes)
  const label=roads[0]?.name+' '+x+','+z
  assert(source&&lanes.length,label)
  const b=block(x,z,0),site=new PlantingSite(b)
  const t=[...correctedTrees(b)].find(t=>t.key===source.key)
  const far=[...correctedTrees(block(x,z,2),7)].find(t=>t.key===source.key)
  assert(t&&far&&t.x===far.x&&t.z===far.z&&t.h===source.h,label)
  assert(Math.hypot(t.x+t.dx-x-source.dx,t.z+t.dz-z-source.dz)<.001,label)
  const clearance=Math.min(...lanes.map(l=>gap(t.x,t.z,l)))
  assert(clearance>.23&&site.clear(t.x,t.z,.14,.57),label)
  closest=Math.min(closest,clearance)
}
// Resolve all planting, including low borders that bypass correctedTrees.
for(const [x,z,id] of [[-1791.8,4128.78,7638111],[-2214.89,44084.77,83018703],[14207.61,4014.79,7632443]]){
  area(x,z,150)
  const b=block(x,z,0)
  const lanes=[...world.segments(x,z,12)].filter(r=>r.id===id).flatMap(vergeLanes)
  assert(lanes.some(l=>gap(x,z,l)<0))
  assert(!new PlantingSite(b).clearOfPaths(x,z,.04))
  treesIn(b)
  assert(b.crowns.length)
  for(const t of b.crowns)for(const l of lanes)assert(gap(t.x+b.ox,t.z+b.oz,l)>=0,id+' '+t.key)
}
console.log({roots:roots.length,closest})
