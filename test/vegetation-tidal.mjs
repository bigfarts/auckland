// Tall coastal crowns on the mainland, the Manukau Harbour and Aotea.
// Probe the measured canopy height, new bank, outward lean, and handoff
// across the near/far vegetation blocks. A return can move across an
// ownership line, so check both blocks for duplicate or missing stems.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {wetlandAt} from '../src/auckland/vegetation-wetlands.js'

const sites=[
  [1054654414,-13331.5,-7507.5,37.28],
  [2227336779,-596.5,-53908.5,31.111],
  [1421169666,-1626.5,-1719.5,22.419],
  [1977563362,-1722.5,-37615.5,28.545],
  [1773228405,-3196.5,-519.5,26.636],
  [862759492,-4639.5,-26575.5,25.763],
  [297401578,-4691.5,-4754.5,28.334],
  [758397742,-8104.5,28057.5,25.508],
  [3631596046,-9058.5,11793.5,30.814],
  [301791393,2069.5,-4324.5,26.547],
  [597952835,1988.5,-10697.5,20.231],
  [480090328,3384.5,-735.5,24.241],
  [1046336849,51220.5,-69132.5,23.942],
  [573307275,54418.5,-70541.5,22.514],
  [3960377940,54735.5,-71291.5,20.622],
  [3009477944,55741.5,-71359.5,24.017],
  [489120951,5111.5,-4032.5,21.295],
  [3781634193,9952.5,-888.5,29.713]
]
const {area,world}=district()
let fixed=0,probes=0,crossed=0
for(const [key,x,z,top] of sites){
  area(x,z,308)
  const raw=[...world.trees(x,z,1)].find(t=>t.key===key)
  let p
  for(const [size,level] of [[60,0],[60,2],[120,2]]){
    const b=new District(world,Math.floor(x/size)*size,Math.floor(z/size)*size,size,level,1)
    const site=new PlantingSite(b)
    const trees=[...resolvedTrees(site)].filter(t=>t.key===key)
    assert.equal(trees.length,1,'Expected one root for '+key)
    const [t]=trees
    assert(t.bankLean,'Missing bank anchor for '+key)
    if(!p){p=t;fixed++}
    assert(Math.abs(t.y+t.h-top)<.003)
    assert(Math.hypot(t.x-p.x,t.z-p.z)<.01)
    assert(Math.hypot(x+raw.dx-t.x-t.dx,z+raw.dz-t.z-t.dz)<.01)
    assert(t.y>2.379&&t.y>world.terrain(x,z)+.679)
    assert(t.bluff&&t.grove&&t.rootForm===2)
    assert(!site.paved(t.x,t.z)&&!wetlandAt(world,t.x,t.z))
    assert(world.canopy(t.x,t.z)>=2.68)
    if(!b.covers(t.x,t.z)){
      const d=new District(world,Math.floor(t.x/size)*size,Math.floor(t.z/size)*size,size,level,1)
      assert(![...resolvedTrees(new PlantingSite(d))].some(u=>u.key===key))
      crossed++
    }
    probes++
  }
}
assert.equal(fixed,sites.length)
assert.equal(probes,sites.length*3)
assert(crossed>=2)
console.log(fixed,'coastal crowns across',probes,'streaming blocks including',crossed,'owner crossings')
