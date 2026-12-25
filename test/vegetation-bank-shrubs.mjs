// node test/vegetation-bank-shrubs.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {trunkSize} from '../src/auckland/vegetation-species.js'
import {treeForm} from '../src/auckland/vegetation-packet.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {openRoot,lowGrowth} from '../src/auckland/vegetation-bank-shrubs.js'
import {openShrubs} from '../src/auckland/vegetation-bank-shrubs-data.js'

const {world,area}=district()
const occurrences=[0,0],levels=[0,0,0,0]
for(const [id,text] of Object.entries(openShrubs)){
  const [i,j]=id.split('_').map(Number),sheet={x:1200*i,z:1200*j}
  const bytes=Buffer.from(text,'base64')
  assert.equal(bytes.length%3,0)
  let prior=-1
  for(let k=0;k<bytes.length;k+=3){
    const word=bytes.readUIntLE(k,3)
    const phase=(word>>2)&1,level=word&3,pixel=word>>>3
    assert((word>>>2)>prior,'Ambiguous shrub site '+id)
    prior=word>>>2
    assert(pixel%1200>0&&pixel%1200<1199&&pixel>=1200&&pixel<1199*1200)
    occurrences[phase]++
    levels[level]++
    const x=sheet.x+pixel%1200+.5,z=sheet.z+Math.floor(pixel/1200)+.5
    const site={world:{at:()=>sheet},block:{quality:1-phase}}
    const t={form:'shrub',h:1.71,rx:1.31,rz:1.31,key:pixel}
    openRoot(site,t,x,z)
    assert.equal(t.h,1.71,'original placement reserve lost')
    lowGrowth(site)
    assert.equal(t.form,'fescue')
    assert.equal(t.h,.117+.042*level)
    assert.equal(trunkSize(t),0)
    assert(Math.max(t.rx,t.rz)<.281)
  }
}
assert.deepEqual(occurrences,[51676,34787])
assert.deepEqual(levels,[79021,5847,1231,364])
const cache=new Map()
for(let i=0;i<=2;i++){
  const fg=plant('fescue',i,cache),bg=plant('shrub',i,cache)
  const vertices=q=>q.reduce((n,[g])=>n+g.attributes.position.count,0)
  assert(vertices(fg)<vertices(bg))
  for(const [g] of fg){
    const p=g.attributes.position
    for(let j=0;j<p.count;j++){
      assert(Math.hypot(p.getX(j),p.getZ(j))*.259*.281<.32)
      assert((p.getY(j)*.097-.041)*.243<.25)
    }
  }
}

const west=[-1980,1140]
const fixtures=[
  // Block origin, quality, prior shrub key and low height. Different
  // phases have different x,z positions and must match independently.
  [...west,2,1424598414,.117],[...west,0,3791588828,.117],
  [-10440,-4680,1,2469497865,.201],[-10440,-4680,1,3267293554,.117],
  [11280,11940,2,2380834955,.117],[-8700,-6660,2,1485325201,.117],
  [2160,5280,2,3034119809,.117],[-1320,120,0,2462743512,.117],
]
for(const [x,z,quality,key,h] of fixtures){
  area(x+30,z+30,240)
  const b=new District(world,x,z,60,0,quality)
  treesIn(b,false)
  const t=b.crowns.filter(p=>p.key===key)
  assert.equal(t.length,1,'Missing or duplicate shrub '+key)
  assert.equal(t[0].h,h)
  assert.equal(treeForm(t[0]),'fescue')
  if(x===west[0]&&z===west[1]){
    // Keep the 3.6 m laser peak on the other side of the same building.
    const survey=b.crowns.find(p=>p.key===2296417798)
    assert.equal(treeForm(survey),'shrub')
    assert.equal(survey.h,3.6)
    assert.equal(survey.x+x,-1977.5)
    assert.equal(survey.z+z,1182.5)
    const site={world,block:b},probe={...t[0],form:'shrub',h:1.71}
    const guards=[{h:1.399},{deck:true},{dx:.3},{trim:{}},{fittedAxes:[]}]
    for(const guard of guards)openRoot(site,{...probe,...guard},x+probe.x,z+probe.z)
    openRoot(site,probe,x+probe.x+36,z+probe.z)
    assert.equal(site.lowRoots,undefined)
  }
}
console.log('Open shrub sites across',Object.keys(openShrubs).length,'pages. Normal/reduced',occurrences,'by height',levels)
