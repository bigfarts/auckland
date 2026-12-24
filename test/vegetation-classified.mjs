import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {surveyCrowns} from '../src/auckland/vegetation-classified.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {touchesFurniture} from '../src/auckland/vegetation-furniture.js'
import {missingCanopies} from '../src/auckland/vegetation-recovery.js'
import {fittedTree} from '../src/auckland/forest.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {canopyCell} from '../src/auckland/canopy-light.js'
import {forest} from '../src/auckland/outlook-build.js'
import {bakeTrees} from '../scripts/auckland/canopy-bake.mjs'
import {amendedCanopy} from '../src/auckland/canopy-changes.js'
import {treePage,loadChanges} from '../scripts/auckland/canopy-tables.mjs'

const review=JSON.parse(readFileSync(new URL('../scripts/auckland/classified-crowns.json',import.meta.url)))
assert.deepEqual(surveyCrowns.map(([x,z])=>[Math.floor(x),Math.floor(z)]),Object.values(review).flat())
const pages=new Map()
for(const row of surveyCrowns){
  const [x,z]=row
  const id=Math.floor(x/1200)+'_'+Math.floor(z/1200)
  if(!pages.has(id))pages.set(id,[])
  pages.get(id).push(row)
}

function checkWalk({world,area},row){
  const [x,z,h,rx,rz,y]=row
  area(x,z,180)
  const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  const site=new PlantingSite(b,7)
  assert(site.clear(x,z,.35,.88)&&!site.paved(x,z)&&!touchesFurniture(site,x,z,.62)&&
    sealDistance(world,x,z,3)>.5,'Obstructed site at '+[x,z])
  const nearby=[...resolvedTrees(site,7)].filter(t=>Math.hypot(t.x-x,t.z-z)<2)
  assert.equal(nearby.length,1,'Missing or duplicate tree at '+[x,z])
  const [t]=nearby
  assert(t.classified&&t.recovered&&Math.abs(t.y-y)<.006)
  assert.deepEqual([t.x,t.z,t.h,t.rx,t.rz],[x,z,h,rx,rz])

  // Measure the actual horizontal transform. The clearance solver can
  // rotate and prune it while leaving the nominal radii untouched.
  const tree=fittedTree(site,t)
  const [{form,data:m}]=treePacket([tree],1)
  if(form==='road-young'||form==='road-standard'){
    const area=Math.abs(m[0]*m[10]-m[2]*m[8])/(rx*rz*.259**2)
    assert(area>.8&&area<1.001,'Distorted measured crown at '+[x,z])
    const opacity=day=>canopyCell(tree,day,1.23,h*rx*rz)>>>24
    assert(opacity(193)>0&&opacity(193)<opacity(46),'Deciduous winter skeleton')
  }
}

// Both an old page with recovery and the regenerated page must show
// exactly one canopy, within the quantisation bounds of the AKV2 format.
function checkPage(id,page){
  const [i,j]=id.split('_').map(Number)
  const {stem,spread}=forest(i,j,page.getUint32(8,true),page)
  for(const [x,z,h,rx,rz,y] of pages.get(id)){
    let count=0
    for(let k=0;k<stem.length;k+=4){
      if(Math.hypot(stem[k]-x,stem[k+2]-z)>.02)continue
      assert(Math.abs(stem[k+1]-y)<.022&&Math.abs(stem[k+3]-h)<.126)
      assert(Math.abs(spread[k]/10-rx)<.051&&Math.abs(spread[k+1]/10-rz)<.051)
      count++
    }
    assert.equal(count,1,'Skyline placement at '+[x,z])
  }
}
// A recovered tree must also be present in the compiled canopy once
// the regional edits have been regenerated.
function checkBake({id,page}){
  const [i,j]=id.split('_').map(Number)
  const missing=missingCanopies(i,j,page.getUint32(8,true),page)
  for(const [x,z] of pages.get(id))assert(!missing.some(t=>Math.hypot(t.x-x,t.z-z)<.02))
  checkPage(id,page)
}

// Release the walk cache before rebuilding the skyline. Use --packed
// to verify the delivered regional edits without rebuilding them.
function walk(){
  const atlas=district()
  for(const row of surveyCrowns)checkWalk(atlas,row)
}
walk()
for(const id of pages.keys())checkPage(id,treePage(id))
if(process.argv.includes('--packed')){
  const edits=loadChanges(process.env.CANOPY_DIR)
  for(const id of pages.keys())checkBake({id,page:amendedCanopy(treePage(id),edits)})
}else await bakeTrees([...pages.keys()],1,checkBake)
console.log({surveyCrowns:surveyCrowns.length,pages:[...pages.keys()]})
