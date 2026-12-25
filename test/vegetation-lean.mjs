// node test/vegetation-lean.mjs [--all] [--controls output.f32]
import assert from 'node:assert/strict'
import {closeSync,openSync,writeSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {fittedTree,originalTree} from '../src/auckland/forest.js'
import {treeForm,treePacket} from '../src/auckland/vegetation-packet.js'
import {leanPages} from '../src/auckland/vegetation-lean-data.js'
import {regionalSpread,surveyedLean} from '../src/auckland/vegetation-spread.js'
import {amendedCanopy} from '../src/auckland/canopy-changes.js'
import {forest} from '../src/auckland/outlook-build.js'
import {loadChanges,treePage} from '../scripts/auckland/canopy-tables.mjs'
import {raster,safe,candidates} from '../scripts/auckland/vegetation-lean-profile.mjs'

// The observed footprint is well to the other side of the registered
// stem. A direct change or a simple cap around the origin overshoots.
// Retain legal steps along the displacement and keep earlier legal
// choices in their original order, separate from the fallback.
const stemCase={h:12,dx:1.25,dz:0}
for(const x of [-3.5,-2.5,-1.25]){
  const [first,retry]=candidates(stemCase,{x,z:0},{x:0,z:0})
  if(x===-3.5)assert.equal(first.length,0)
  if(x===-2.5)assert.deepEqual(first,[[-.5,0],[-.75,0]])
  if(x===-1.25)assert.equal(retry.length,0)
  else assert(retry.some(([u,v])=>u<0&&v===0))
  const seen=new Set()
  for(const [u,v] of [...first,...retry]){
    assert(Number.isInteger(4*u)&&Number.isInteger(4*v))
    assert(Math.hypot(u,v)<=.1245*stemCase.h)
    const change=Math.hypot(u-stemCase.dx,v-stemCase.dz)
    assert(change>=.5&&change<=2)
    seen.add(u+','+v)
  }
  assert.equal(seen.size,first.length+retry.length)
}

// At 12.8 m, rounding a diagonal shift to [1.25, 1] still exceeds
// the limit by 7 mm. The inner [1, 1] alternative remains legal.
const diagonal={h:12.8,dx:0,dz:0}
const [inside]=candidates(diagonal,{x:2,z:2},{x:0,z:0})
assert.deepEqual(inside,[[1,1]])

const {area,world}=district(),changes=loadChanges(),pages=Object.keys(leanPages)
const review=process.argv.indexOf('--controls')
const output=review>0?openSync(process.argv[review+1],'w'):undefined
const all=output!==undefined||process.argv.includes('--all')
let total=0,walk=0,regional=0,adjust=0
const sample=new Set(['9_10','-3_-6','8_2',pages[0],pages[45],pages[80],pages[130]])
for(const id of pages.sort((a,b)=>{
  const [x,z]=a.split('_').map(Number),[u,v]=b.split('_').map(Number)
  return z-v||x-u
})){
  const bytes=Buffer.from(leanPages[id],'base64')
  assert.equal(bytes.length%12,0)
  const [i,j]=id.split('_').map(Number)
  const expected=new Map()
  for(let o=0;o<bytes.length;o+=12){
    total++
    const key=bytes.readUInt32LE(o),u=key>>>16,v=key%65536
    assert.ok(u<60000&&v<60000&&u%50===25&&v%50===25)
    assert.ok(!expected.has(key))
    expected.set(key,bytes.subarray(o+4,o+12))
  }

  const view=amendedCanopy(treePage(id),changes)
  const cluster=forest(i,j,view.getUint32(8,true),view)
  const {stem,spread,kind}=cluster
  let n=0
  for(let k=0;k<stem.length;k+=4){
    const u=Math.round(stem[k]*50)-i*60000,v=Math.round(stem[k+2]*50)-j*60000
    const row=expected.get(u*65536+v)
    if(!row)continue
    n++
    assert.deepEqual([stem[k+3]*4,spread[k],spread[k+1],kind[k],spread[k+2],spread[k+3]],
      [row[0],row[1],row[2],row[5],row[6],row[7]],'Horizon mismatch on '+id)
  }
  assert.equal(n,expected.size)
  regional+=n
  const fixed=spread.slice()
  regionalSpread(i,j,cluster)
  assert.deepEqual(spread,fixed)

  if(!all&&!sample.has(id))continue
  for(const [key,r] of expected){
    const x=i*1200+(key>>>16)/50,z=j*1200+(key%65536)/50
    const dx=(r[6]-128)/12,dz=(r[7]-128)/12
    area(x,z,286)
    for(const level of [0,1,2]){
      const size=60*(1<<level)
      const block=new District(world,Math.floor(x/size)*size,Math.floor(z/size)*size,size,level,2)
      const site=new PlantingSite(block),label=id+' '+x+', '+z+' L'+level
      const trees=[...resolvedTrees(site)].filter(t=>t.x===x&&t.z===z)
      assert.equal(trees.length,1,label)
      const raw=trees[0],t=originalTree(site,raw),next=fittedTree(site,raw)
      for(const name of ['x','y','z','key','h','rx','rz','light','form','raised'])assert.equal(next[name],t[name],label+' '+name)
      const [{form,data:a}]=treePacket([t],2),[{form:other,data:b}]=treePacket([next],2)
      assert.equal(other,form)
      for(let k=0;k<26;k++)if(k!==4&&k!==6)assert.equal(b[k],a[k],label+' field '+k)
      assert.ok(Math.abs(next.dx-dx)+Math.abs(next.dz-dz)<.001,label+' lean')
      assert.ok(Math.hypot(dx,dz)<=next.h*.125,label+' stem')
      assert.ok(Math.hypot(t.dx-dx,t.dz-dz)<=2.00001,label+' walking displacement')
      assert.ok(safe(site,next,a,b,form),label+' clearance')
      adjust=Math.max(adjust,Math.hypot(t.dx-dx,t.dz-dz)*1.08/t.h)
      if(level===0){
        for(const field of ['beside','tagged','reference','grove','berm','inferred','bank']){
          const protectedTree={...raw,[field]:true}
          assert.equal(surveyedLean(protectedTree,treeForm),protectedTree)
        }
        for(const field of ['x','z','h','rx','rz','dx','dz']){
          const stale={...raw,[field]:raw[field]+.26}
          assert.equal(surveyedLean(stale,treeForm),stale)
        }
        if(output!==undefined)for(const f of [
          Float32Array.of(x,z,t.h,t.y),raster(form,a,0),raster(form,b,0)
        ])writeSync(output,f)
      }
      walk++
    }
  }
}
if(output!==undefined)closeSync(output)
assert.equal(total,236)
assert.equal(regional,total)
assert.ok(walk>9&&(!all||walk===3*total))
assert.ok(adjust<.2)
console.log({total,walk,regional,adjust})
