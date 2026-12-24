// node test/vegetation-street-habits.mjs [--all]
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {originalTree,fittedTree} from '../src/auckland/forest.js'
import {treeForm} from '../src/auckland/vegetation-packet.js'
import {seasonalFamily} from '../src/auckland/canopy-calendar.js'
import {habitPages} from '../src/auckland/vegetation-habit-data.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {amendedCanopy} from '../src/auckland/canopy-changes.js'
import {forest} from '../src/auckland/outlook-build.js'
import {loadChanges,treePage} from '../scripts/auckland/canopy-tables.mjs'

const changes=loadChanges(),{world,area}=district()
let total=0,seen=0,near=0,narrowed=0,expected=0
const sample=new Set(['0_3','12_18'])
for(const [id,text] of Object.entries(habitPages)){
  const [i,j]=id.split('_').map(Number)
  const cells=new Map(),b=Buffer.from(text,'base64')
  assert.equal(b.length%8,0)
  for(let k=0;k<b.length;k+=8){
    const address=b.readUInt32LE(k)
    assert.ok(!cells.has(address))
    const code=b[k+7]
    assert.ok((code&15)>0&&(code&15)<=14)
    cells.set(address,k)
  }
  const v=amendedCanopy(treePage(id),changes)
  const {stem,kind,spread}=forest(i,j,v.getUint32(8,true),v)
  for(let k=0;k<stem.length;k+=4){
    const x=Math.round(stem[k]*50)-i*60000,z=Math.round(stem[k+2]*50)-j*60000
    const offset=cells.get(x*65536+z)
    if(offset===undefined)continue
    const code=b[offset+7]
    if(code>>>6){
      const width=1-(code>>>6)/10
      for(let n=0;n<2;n++)assert.equal(spread[k+n],Math.round(b[offset+5+n]*width),'Regional width '+id)
      narrowed++
    }
    assert.equal(kind[k],code&16?0:1,'Regional family '+id)
    seen++
  }
  total+=cells.size
  if(!sample.has(id)&&!process.argv.includes('--all'))continue
  area(i*1200+600,j*1200+600,840)
  for(const [key,offset] of cells){
    const code=b[offset+7]
    const x=(key>>>16)/50+i*1200,z=(key&65535)/50+j*1200
    const ox=Math.floor(x/60)*60,oz=Math.floor(z/60)*60
    // A stem shifted around a driveway can still belong to the
    // neighbouring worker cell that contains its original survey point.
    let site,raw
    for(const dx of [0,-60,60])for(const dz of [0,-60,60]){
      if(raw||x<ox+dx-3||x>ox+dx+63||z<oz+dz-3||z>oz+dz+63)continue
      site=new PlantingSite(new District(world,ox+dx,oz+dz,60,0,2))
      raw=[...resolvedTrees(site)].find(t=>Math.hypot(t.x-x,t.z-z)<.018)
    }
    expected++
    if(!raw)continue
    const t=fittedTree(site,raw),old=originalTree(site,raw)
    if(!t.streetHabit)continue
    assert.equal(t.streetHabit,code)
    for(const field of ['x','y','z','h','key'])assert.equal(t[field],old[field])
    if(code>>>6)for(const field of ['rx','rz'])
      assert.ok(Math.abs(t[field]-old[field]*(1-(code>>>6)/10))<1e-6)
    assert.equal(treeForm(t),code&16?'road-broad':'road-trailing')
    assert.equal(seasonalFamily(treeForm(t)),code&16?0:2)
    near++
  }
}
assert.ok(total>400&&narrowed>100&&seen>.97*total&&near>.97*expected)
console.log({total,seen,narrowed,near,expected})
