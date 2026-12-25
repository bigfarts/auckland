// node test/stack-ridges.mjs [--mesh]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {pathBounds} from '../src/auckland/world.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {roofFixtures} from '../src/auckland/outlook-roof-fixtures.js'
import {stackCover,stackSites,stackStamp} from '../src/auckland/architecture-stack-covers.js'
import {roofJunctions} from '../src/auckland/architecture-stack-ridges.js'
import {facadeModel} from '../src/auckland/architecture-primary.js'
import {stackRecords} from '../src/auckland/architecture-stack-survey.js'

const {get,world}=district()
const checked=new Set(stackSites.map(row=>row[0]))
const stats={pages:0,records:0,skyline:0,other:0,meshes:0}
const all=process.argv.includes('--mesh')
for(const [key,rows] of Object.entries(roofJunctions)){
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const records=new Map(rows)
  assert.equal(records.size,rows.length)
  const sheet={x:s.x,z:s.z,b:[]}
  let refitted=false
  for(const r of s.b){
    const id=r[0],p=r[13]
    if(!p?.length)continue
    const x=s.x+.1*p[1],z=s.z+.1*p[2]
    const m={s,id,r}
    if(!records.has(id)){
      if(!checked.has(id)){
        assert.equal(stackCover(m,x,z),undefined)
        stats.other++
      }
      continue
    }
    assert(!checked.has(id))
    assert(!stackRecords(s)?.has(id))
    assert.equal(r[6],1)
    assert.equal(p.length,6)
    assert.equal(p[3],9)
    assert.equal(p[4],7)
    assert(p[5]>=8&&p[5]<=13)
    assert.equal(stackStamp(m,x,z),records.get(id))
    assert.equal(stackCover(m,x,z)?.kind,'clear')
    // A later survey can change a ridge without moving the probe.
    // Only the rechecked pitch should still suppress the shaft.
    const old=facadeModel(m)
    const updated=old.r!==r
    if(updated){
      assert.deepEqual(old.r[13],p)
      assert.notEqual(stackStamp(old,x,z),records.get(id))
      assert.equal(stackCover(old,x,z),undefined)
      refitted=true
    }
    assert.equal(stackCover({...m,s:sheet},x,z)?.kind,'clear')
    assert.equal(stackCover(m,x-.02,z),undefined)
    assert.equal(stackCover({...m,s:{x:s.x,z:s.z+1200}},x,z+1200),undefined)
    const newer=r.slice()
    newer[13]=p.slice()
    newer[13][5]++
    assert.equal(stackCover({...m,r:newer},x,z),undefined)
    newer[13]=p
    newer[4]++
    assert.equal(stackCover({...m,r:newer},x,z),undefined)
    sheet.b.push(r)
    stats.records++
    if(!all&&!updated&&stats.records%79!==1)continue
    const centre=pathBounds(r[1],.1,s.x,s.z)
    for(let level=0;level<3;level++){
      class Probe extends District{
        box(a,b,c,w,h,d,...other){
          assert(!(w===.843&&d===.651||w===.272&&d===.272||w===.029&&d===1.817),id)
          super.box(a,b,c,w,h,d,...other)
        }
        pipe(a,b,radius,tint,mat,...other){
          assert(!(mat==='metal'&&radius===.103),id)
          super.pipe(a,b,radius,tint,mat,...other)
        }
      }
      const b=new Probe(world,centre.x-.005,centre.z-.005,.01,level,1)
      homes(b)
      assert(b.finish().parts.length>0)
      stats.meshes++
    }
  }
  assert.equal(sheet.b.length,records.size,key)
  if(all||refitted||stats.pages%17===0){
    const file=new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url)
    const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
    const {city}=outlook(raw,false)
    assert.equal(roofFixtures(sheet,city),null)
    stats.skyline+=sheet.b.length
  }
  stats.pages++
}
assert(stats.pages>0&&stats.records>0&&stats.other>stats.records)
console.log(stats)
