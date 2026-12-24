// Verify the actual material colours at both roof levels. Stale entries
// must never tint another plan, a shifted upper volume or a neighbouring wall.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {pathBounds} from '../src/auckland/world.js'
import {stepStamp,stepTone,finishPackedTones} from '../src/auckland/architecture-colour.js'
import {stepTones,stepPages} from '../src/auckland/architecture-step-colour-data.js'
import {warehouseRanges} from '../src/auckland/architecture-warehouse-data.js'
import {roofPages} from '../src/auckland/roof-levels.js'

const {get,world,area}=district(),found=new Set()
const pages=new Set(Object.keys(stepPages))
for(const [key,page] of Object.entries(warehouseRanges))if(page.slice(2).some(q=>stepTones[q[3][0]]))pages.add(key)
for(const [key,page] of Object.entries(roofPages))if(page.slice(2).some(q=>stepTones[q[0]]))pages.add(key)
const shade=(c,k)=>c[k]<<16|c[k+1]<<8|c[k+2]
for(const key of pages){
  const s=get(key)
  const raw=gunzipSync(Buffer.from(readFileSync(
    new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
  const offset=16+14*raw.readUInt32LE(8),n=raw.readUInt32LE(offset),size=raw.readUInt32LE(offset+4)
  const p=raw.subarray(offset+8),sky=outlook(raw,false).city
  for(const span of stepPages[key]?.[2]||[]){
    const {first,count,tone,prior}=span
    for(let k=first;k<first+count;k++){
      assert.equal(sky.colour[k*4+3],19)
      assert.equal(shade(sky.colour,k*4),tone)
    }
    // A previous owner or a stale packed colour prevents this edit.
    for(const conflict of [true,false]){
      const original=new Uint8Array(n*4)
      for(let k=first;k<first+count;k++)original.set([prior>>16,prior>>8&255,prior&255,19],k*4)
      if(!conflict)p[8*n+first]^=1
      finishPackedTones(s.i,s.j,p,n,size,original,conflict?[{first,end:first+count}]:null)
      assert.equal(shade(original,first*4),prior)
      if(!conflict)p[8*n+first]^=1
    }
  }
  for(const r of s.b){
    const id=r[0],q=stepTones[id]
    if(!q)continue
    assert(!found.has(id))
    found.add(id)
    const [stamp,prior,low,high]=q
    assert.equal(stamp,stepStamp(r))
    const h=.1*r[10][0][0],base=.1*r[2],wall=.1*r[3]
    assert.notEqual(low,high)
    assert.equal(stepTone(r,h,prior),high)
    assert.equal(stepTone(r,0,prior),low)
    assert.equal(stepTone(r,h+.1,prior),prior)
    assert.equal(stepTone(r,h,prior^1),prior^1)
    const shifted=structuredClone(r)
    shifted[10][0][1][0]++
    assert.equal(stepTone(shifted,h,prior),prior)
    const {x,z}=pathBounds(r[1],.1,s.x,s.z)
    area(x,z,187)
    for(const level of [0,1,2]){
      const b=new District(world,x-.01,z-.01,.02,level,1)
      const emit=b.face.bind(b),seen=new Set()
      b.face=(material,colour,...points)=>{
        if(material==='archIron'){
          const y=points[0][1]-base
          assert(Math.min(Math.abs(y-wall),Math.abs(y-h))<.001)
          assert.equal(colour,Math.abs(y-h)<.001?high:low)
          seen.add(colour)
        }
        return emit(material,colour,...points)
      }
      homes(b)
      assert.equal(seen.size,2)
    }
    const packed=r.slice()
    packed[5]=prior
    for(const city of [blocks([[s.i,s.j,[packed]]]),sky]){
      const seen=new Set()
      for(const k of city.index){
        if(city.colour[4*k+3]!==19||city.owner[2*k]!==Math.floor(x/60)||city.owner[2*k+1]!==Math.floor(z/60))continue
        const y=city.position[3*k+1]/(city===sky?32:1)-base
        const tint=shade(city.colour,4*k)
        if(tint===low&&Math.abs(y-wall)<.018||tint===high&&Math.abs(y-h)<.018)seen.add(tint)
        if(city!==sky)assert(tint===low||tint===high)
      }
      assert.equal(seen.size,2,id)
    }
  }
}
assert(found.size>0&&found.size===Object.keys(stepTones).length)
console.log(found.size,'stepped roof pairs in walking meshes and both skyline forms')
