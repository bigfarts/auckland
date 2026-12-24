// node test/vegetation-wooded-banks.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {woodlandCover} from '../src/auckland/vegetation-woodland.js'
import {amendedCanopy} from '../src/auckland/canopy-changes.js'
import {loadChanges,treePage} from '../scripts/auckland/canopy-tables.mjs'
import {plants} from '../scripts/auckland/canopy-records.mjs'

const {world,area,get}=district()
const tile=get('4_-1')
const u=(5010-tile.x-2)/4,v=(-214-tile.z-2)/4,k=u+300*v
// The measured tree cover is dark blue-green in the orthophoto. A
// similar colour on flat ground or one isolated tree is insufficient.
assert(tile.cover[k]>42&&tile.zone[k]===3)
assert(woodlandCover(tile)[k]>200)
const flat=new Int16Array(tile.heights.length)
assert.equal(woodlandCover({...tile,heights:flat})[k],0)
const low=Uint8Array.from(tile.cover)
for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(i||j)low[k+i+j*300]=6
assert.equal(woodlandCover({...tile,cover:low})[k],0)
const homes=Uint8Array.from(tile.zone)
homes[k]=16
assert.equal(woodlandCover({...tile,zone:homes})[k],0)

const models=new Map()
let roots=0,vertices=0
for(const [cx,cz] of [[5008,-206],[5018,-264],[-4770,-8910],[-2670,8850]]){
  area(cx,cz,210)
  const ox=Math.floor(cx/60)*60,oz=Math.floor(cz/60)*60
  let reference
  for(const [level,size] of [[0,60],[1,60],[2,60],[0,120]]){
    const b=new District(world,Math.floor(cx/size)*size,Math.floor(cz/size)*size,size,level,2)
    const site=new PlantingSite(b)
    treesIn(b)
    const seen=new Set()
    for(const t of b.crowns){
      if(!t.bank||!t.pitch||t.form!=='scrub'&&t.form!=='shrub')continue
      const x=b.ox+t.x,z=b.oz+t.z
      if(x<ox||z<oz||x>=ox+60||z>=oz+60)continue
      assert(!seen.has(t.key))
      seen.add(t.key)
      assert(Math.abs(t.y-site.elevation(x,z))<.01)
      assert(t.h<world.canopy(x,z))
      if(level||size!==60)continue
      roots++
      const [{data:m,form,bank}]=treePacket([t],b.quality)
      assert(bank&&m.every(Number.isFinite))
      for(const lod of [0,1,2]){
        const k=form+lod
        if(!models.has(k))models.set(k,plant(form,lod,new Map()))
        for(const [g] of models.get(k)){
          const p=g.attributes.position
          for(let i=0;i<p.count;i++){
            const X=x+m[0]*p.getX(i)+m[8]*p.getZ(i)
            const Z=z+m[2]*p.getX(i)+m[10]*p.getZ(i)
            assert(site.clear(X,Z,.02),'Growth crosses a path or wall at '+[X,Z])
            vertices++
          }
        }
      }
    }
    assert(seen.size>25,'Missing low canopy at '+[cx,cz])
    if(reference)assert.deepEqual(seen,reference,'Plants changed at a seam or distance threshold')
    reference=seen
  }
}

// Walking and distant trees must agree at the observed bank.
area(tile.x+600,tile.z+600,758)
const updates=loadChanges(process.argv.find(x=>x.startsWith('--dir='))?.slice(6))
const page=amendedCanopy(treePage('4_-1'),updates)
const expected=plants(tile,world)
const actual=Buffer.from(page.buffer,page.byteOffset+16,page.getUint32(8,true)*14)
assert(actual.equals(expected),'The distant canopy needs a new bake')
console.log({roots,vertices,packedTrees:expected.length/14})
