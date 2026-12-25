// node test/byron-verge.mjs [--bake]
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {touchesFurniture} from '../src/auckland/vegetation-furniture.js'
import {spencer} from '../src/auckland/architecture-spencer-plan.js'
import {forest} from '../src/auckland/outlook-build.js'
import {bakeTrees} from '../scripts/auckland/canopy-bake.mjs'
import {treePage,loadChanges} from '../scripts/auckland/canopy-tables.mjs'
import {amendedCanopy} from '../src/auckland/canopy-changes.js'

const id='1_-7'
const roots=[[-34.1,36.7,29.30],[-17.9,37.5,26.37],[15.1,37.25,24.04],[37.6,36.33,34.13]]
const [x,z]=spencer.axis
const {world,area}=district()
area(x,z,181)
const b=new District(world,x-76,z-76,152,0,2)
const site=new PlantingSite(b,7)
const stem=[...resolvedTrees(site,7)]
function checkPage(page){
  const {stem}=forest(1,-7,page.getUint32(8,true),page)
  for(const [u,v,h] of roots){
    const [x,z]=spencer.point(u,v)
    let n=0
    for(let j=0;j<stem.length;j+=4){
      if(Math.hypot(x-stem[j],z-stem[j+2])>1.25)continue
      assert(Math.hypot(x-stem[j],z-stem[j+2])<.022)
      assert(Math.abs(stem[j+1]+stem[j+3]-h)<.158)
      n++
    }
    assert.equal(n,1)
  }
}
for(const [u,v,h] of roots){
  const [x,z]=spencer.point(u,v)
  assert(!world.blocked(x,z,.451)&&!site.paved(x,z)&&site.clear(x,z,.31,.62))
  assert(sealDistance(world,x,z,2)>.68)
  assert(!touchesFurniture(site,x,z,.39))
  const trees=stem.filter(t=>Math.hypot(x-t.x,z-t.z)<1.25)
  assert.equal(trees.length,1)
  const [t]=trees
  assert(t.classified&&t.recovered&&Math.hypot(x-t.x,z-t.z)<.006)
  assert(Math.abs(t.y+t.h-h)<.01)
  for(const q of world.segments(x,z,13)){
    const d=Math.max(0,Math.min(q.len,(x-q.ax)*q.tx+(z-q.az)*q.tz))
    assert(Math.hypot(x-q.ax-d*q.tx,z-q.az-d*q.tz)>q.half+.65)
  }
}
const base=treePage(id)
checkPage(base)
checkPage(amendedCanopy(base,loadChanges(process.env.CANOPY_DIR)))
if(process.argv.includes('--bake'))await bakeTrees([id],1,({page})=>{
  const count=page.getUint32(8,true)
  for(const [u,v] of roots){
    const [x,z]=spencer.point(u,v)
    let hits=0
    for(let k=0;k<count;k++){
      const o=16+k*14
      const X=page.getUint16(o,true)*.02-24+1200,Z=page.getUint16(o+2,true)*.02-24-8400
      if(Math.hypot(x-X,z-Z)<.022)hits++
    }
    assert.equal(hits,1)
  }
  checkPage(page)
})
console.log({byronCrowns:roots.length})
