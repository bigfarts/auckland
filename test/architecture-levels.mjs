// node test/architecture-levels.mjs
// Match the walking, historical worker and fresh skyline cases on every
// affected sheet. Each small vent must have a compatible supporting roof.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {outlook} from '../src/auckland/outlook-build.js'
import {roofFixtures} from '../src/auckland/outlook-roof-fixtures.js'
import {roofPages} from '../src/auckland/roof-levels-data.js'
import {applyRoofLevels,oldRoofLevels,splitLevel} from '../src/auckland/roof-levels.js'
import {within,pathBounds} from '../src/auckland/world.js'
import {roofUniforms} from '../src/auckland/architecture-roof-shader.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {packRoofs} from '../scripts/auckland/packed-roofs.mjs'

const read=(key,folder)=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+folder+'/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const atlas=district()
const stats={pages:0,sites:0,splits:0,panels:0,units:0,fitted:0,registration:0}
for(const [key,[count,size,...records]] of Object.entries(roofPages)){
  const sheet=atlas.get(key)
  const {i,j}=sheet
  const uniforms=roofUniforms({photoArea:{value:{x:sheet.x,y:sheet.z,z:1}}})
  const aligned=uniforms.roofVents.value
  let groups=0
  const plan=new Map(sheet.b.map(r=>[r[0],r]))
  const original=read(key,'sheets')
  const source=new Map(JSON.parse(original.subarray(-original.readUInt32LE(16))).b.map(r=>[r[0],r]))
  const raw=read(key,'outlook')
  const start=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(start)
  const len=raw.readUInt32LE(start+4)
  const p=raw.subarray(start+8)
  const city=outlook(raw,false).city
  const old=oldRoofLevels(i,j,p,n,len)||[]
  assert.equal(count,n)
  assert.equal(size,len)
  assert.equal(old.length,records.filter(r=>r[4]).length)
  assert.equal(oldRoofLevels(i,j,p,n+1,len),undefined)
  assert.equal(oldRoofLevels(i,j,p,n,len+1),undefined)
  assert.equal(oldRoofLevels(i,j,p,n,len,old),old)
  // Corrupting one coordinate must disable that update alone.
  if(old.length){
    const at=old[0].first
    p[at]^=1
    assert.equal(oldRoofLevels(i,j,p,n,len)?.length||0,old.length-1)
    p[at]^=1
    const mask=new Uint8Array(n)
    for(const row of old)mask.fill(1,row.first,row.end)
    let added=0
    for(const vertex of city.index){
      if(vertex>=n)added++
      else if(mask[vertex])assert.fail('Historical roof remains in '+key)
    }
    assert(added>0)
  }
  for(const [id,,units,first,count,,shape,shift] of records){
    const r=plan.get(id)
    assert(r,key+' '+id)
    stats.sites++
    const stale=source.get(id)
    stale[4]+=1
    const copy=structuredClone(stale)
    applyRoofLevels(i,j,[stale])
    assert.deepEqual(stale,copy,'Changed source height')
    const again=structuredClone(r)
    applyRoofLevels(i,j,[again])
    assert.deepEqual(again,r,'Idempotent overlay')
    if(shape){
      stats.splits++
      assert(splitLevel(sheet,r))
      assert.equal(r[3],r[4])
      assert.equal(r[3],shape[3])
      assert.deepEqual(r[10],shape[10])
      assert.equal(r[8],0)
      const [height,upper]=r[10][0]
      assert(height>r[3]+26)
      for(let k=0;k<upper.length;k+=2)assert(within(r[1],upper[k],upper[k+1]))
      if(count)assert(old.some(q=>q.first===first&&q.end===first+count))
      const packed=packRoofs(i,j,[shape])
      assert(packed.readUInt32LE(0)>0)
      const m={id,r,s:sheet,...pathBounds(r[1],.1,sheet.x,sheet.z)}
      if(r[6]===4&&Math.max(m.c-m.a,m.d-m.b)>95.6){
        assert.equal(profile(m).form,10)
        stats.panels++
      }
    }
    if(units){
      assert(shift?.length===3&&shift.slice(0,2).every(x=>Number.isInteger(x)&&Math.abs(x)<=16))
      if(shift[0]||shift[1]){
        const at=12*groups++
        const [x,z,dx,dz,c,s,w,d]=aligned.subarray(at,at+8)
        assert.equal(dx,shift[0]*.25)
        assert.equal(dz,shift[1]*.25)
        assert(Math.abs(c*c+s*s-1)<1e-6)
        for(let k=1;k<units.length;k+=5){
          const u=units[k]*.1-x,v=units[k+1]*.1-z
          assert(Math.abs(u*c+v*s)<=w+.0002)
          assert(Math.abs(v*c-u*s)<=d+.0002)
        }
        // Both renderers must pass the swatch check at the registered site.
        let near=0,far=0
        for(let axis=0;axis<3;axis++){
          const q=(shift[2]>>(16-axis*8)&255)/255
          const tint=aligned[at+8+axis]
          near+=(((q+.055)/1.055)**2.4-tint)**2
          far+=(q**2.2-tint)**2
        }
        assert(near<.000096&&far<.000096)
      }
      assert.deepEqual(r[13].slice(1-units.length),units.slice(1))
      const count=(units.length-1)/5
      const isolated=r.slice()
      isolated[13]=units
      const fixtures=roofFixtures({x:sheet.x,z:sheet.z,b:[isolated]},city)
      const support=(fixtures?.index.length||0)/30
      assert.equal(support,count,'Unsupported rooftop equipment at '+id)
      stats.units+=count
      stats.fitted+=support
    }
  }
  assert.equal(uniforms.roofClusters.value,groups)
  assert(groups<=4)
  stats.registration+=groups
  stats.pages++
}
assert(stats.panels>0&&stats.units>0&&stats.splits>0)
assert.equal(stats.fitted,stats.units)
console.log(stats)
