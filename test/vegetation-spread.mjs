// node test/vegetation-spread.mjs [--all]
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {fittedTree,originalTree} from '../src/auckland/forest.js'
import {treeForm,treePacket} from '../src/auckland/vegetation-packet.js'
import {altoPages} from '../src/auckland/vegetation-alto-data.js'
import {spreadPages} from '../src/auckland/vegetation-spread-data.js'
import {regionalSpread,surveyedSpread} from '../src/auckland/vegetation-spread.js'
import {amendedCanopy} from '../src/auckland/canopy-changes.js'
import {forest} from '../src/auckland/outlook-build.js'
import {loadChanges,treePage} from '../scripts/auckland/canopy-tables.mjs'

const {area,world}=district()
const sites=[
  [8.5,3894.5,2241946530,.7],
  [-2352.5,-10479.93,2311018374,.7],
  [1868.5,3117.5,388153105,.8],
  [2081.5,5685.5,1771445394,.8],
  [-961.5,4512.5,852902108,.8],
  [-961.759,4501.418,757382101,.9],
  [-2488.859,3720.753,3987448976,.8],
  [11234.501,17980.383,2057188376,.8]
]
const sample=new Set()
for(const [x,z,k,ratio] of sites){
  area(x,z,270)
  sample.add(Math.floor(x/1200)+'_'+Math.floor(z/1200))
  for(const level of [0,2]){
    const block=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,level,2)
    const site=new PlantingSite(block)
    const tree=[...resolvedTrees(site)].find(t=>t.key===k)
    assert.ok(tree,'Missing source '+k)
    const before=originalTree(site,tree),fitted=fittedTree(site,tree)
    // Check the width-only transform before any separately validated
    // replacement growth habit reorients the scaffold.
    const after=fitted.streetHabit?surveyedSpread(before,treeForm):fitted
    for(const field of ['x','y','z','h','key','light','rx','rz'])assert.equal(fitted[field],after[field])
    for(const field of ['x','y','z','h','key','light','dx','dz'])assert.equal(before[field],after[field])
    for(const flag of ['tagged','reference','grove','berm']){
      const tagged={...before,[flag]:true}
      assert.equal(surveyedSpread(tagged,treeForm),tagged)
    }
    assert.equal(surveyedSpread(after,treeForm),after)
    const [{form,data:m}]=treePacket([before],2)
    const [{form:kind,data:n}]=treePacket([after],2)
    assert.equal(form,kind)
    for(let j=0;j<23;j++){
      const factor=[0,2,8,10].includes(j)?ratio:1
      assert.ok(Math.abs(m[j]*factor-n[j])<.00001,'Transform mismatch '+k+' at '+j)
    }
  }
}

const changes=loadChanges()
let expected=0,matched=0,total=0
const addresses=new Set()
for(const pages of [spreadPages,altoPages])for(const [id,code] of Object.entries(pages)){
  const data=Buffer.from(code,'base64')
  assert.equal(data.length%8,0)
  const [i,j]=id.split('_').map(Number)
  const cells=new Map()
  for(let n=0;n<data.length;n+=8){
    const address=data.readUInt32LE(n),shape=data[n+7]
    assert.ok(address%65536<60000&&(address>>>16)<60000&&[0,1,2,4,5,6,8,9,10].includes(shape))
    const key=id+','+address
    assert.ok(!addresses.has(key),'Duplicate crown on '+key)
    addresses.add(key)
    cells.set(address,n)
    total++
  }
  if(!sample.has(id)&&!process.argv.includes('--all'))continue
  const view=amendedCanopy(treePage(id),changes)
  const trees=forest(i,j,view.getUint32(8,true),view)
  expected+=cells.size
  const {stem,spread}=trees
  for(let k=0;k<stem.length;k+=4){
    const u=Math.round(stem[k]*50)-i*60000,v=Math.round(stem[k+2]*50)-j*60000
    const n=cells.get(u*65536+v)
    if(n===undefined||stem[k+3]*4!==data[n+4])continue
    const factor=data[n+7]&8?.7:data[n+7]&4?.9:.8
    for(let m=0;m<2;m++)assert.equal(spread[k+m],Math.round(data[n+5+m]*factor),id+' old regional radius')
    matched++
  }
  const once=spread.slice()
  regionalSpread(i,j,trees)
  assert.deepEqual(spread,once)
}
assert.ok(total>3000&&matched>.97*expected)
console.log({total,expected,matched})
