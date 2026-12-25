// node test/roof-spans.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds} from '../src/auckland/world.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {previousTerrace,compactTerraces} from '../src/auckland/architecture-compact-terraces.js'
import {spanPages} from '../src/auckland/architecture-span-data.js'
import {spanSite} from '../src/auckland/architecture-span.js'
import {surfaceFacets} from '../src/auckland/architecture-roof-survey.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {homes} from '../src/auckland/homes.js'

const read=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {world,get,area}=district()
const stats={plans:0,chords:0,glass:0}
for(const [key,page] of Object.entries(spanPages)){
  const s=get(key),bare=unpackSheet(read('sheets/'+key))
  const buf=read('outlook/'+key),k=16+14*buf.readUInt32LE(8)
  const n=buf.readUInt32LE(k),size=buf.readUInt32LE(k+4),p=buf.subarray(k+8)
  assert.deepEqual([n,size],page.size)
  const rows=registeredBuildings(s.i,s.j,p,n,size)
  const used=new Set(outlook(buf).city.index)
  for(const site of page.sites){
    const {source,arc,span:[first,count,,tint]}=site
    if(!arc)continue
    const id=source[0],r=s.b.find(row=>row[0]===id)
    assert.deepEqual(bare.b.find(row=>row[0]===id),r)
    assert.deepEqual(previousTerrace(key,r),source)
    assert.equal(spanSite(r),site)
    for(const mutate of [q=>q[1][0]++,q=>q[3]++,q=>q[7]++,q=>q[9]='new',q=>q[13]=[4]]){
      const shifted=structuredClone(source),updated=structuredClone(r)
      mutate(shifted)
      mutate(updated)
      const test=[shifted]
      compactTerraces(s.i,s.j,test)
      assert.equal(test[0],shifted)
      assert(!spanSite(updated))
    }
    const hits=rows.filter(row=>row.first<first+count&&row.end>first)
    assert.equal(hits.length,1)
    const row=hits[0]
    assert.equal(spanSite(row.r),site)
    assert.deepEqual(row.r,r.map((v,k)=>k===5?tint:v))
    for(let v=first;v<first+count;v++)assert(!used.has(v))
    const mesh=blocks([[s.i,s.j,[row.r]]])
    assert(mesh.position.length&&mesh.position.every(Number.isFinite))

    const roof=surfaceFacets(s,arc.vertices,arc.faces,-arc.axis[1],arc.axis[0])
    assert(!roof.steps.length&&!roof.seams.length)
    assert(roof.faces.every(q=>q.det<-.01&&Math.hypot(q.gx,q.gz)<.25))
    let floor=0
    for(const e of edges(corners(r[1],s))){
      floor+=e.z*e.u-e.x*e.v
      const runs=roof.runs(e)
      let end=0,h
      for(const q of runs){
        assert(Math.abs(q.a-end)<.002)
        if(h!=null)assert(Math.abs(h-q.y0)<.002)
        end=q.b
        h=q.y1
      }
      assert(Math.abs(e.w-end)<.002)
      if(e.w>100){
        assert(Math.min(...runs.map(q=>q.y0))<r[2]*.1+8.1)
        assert(Math.max(...runs.map(q=>q.y0))>r[2]*.1+15.6)
        stats.chords+=runs.length
      }
    }
    assert(Math.abs(floor+roof.faces.reduce((a,f)=>a+f.det,0))<.03)

    const m={s,id,r,...pathBounds(r[1],.1,s.x,s.z)}
    area(m.x,m.z,220)
    for(let level=0;level<=2;level++){
      const b=new District(world,m.x-.01,m.z-.01,.02,level,2)
      homes(b)
      const packet=b.finish()
      assert(packet.parts.length&&packet.parts.every(q=>q.p.every(Number.isFinite)))
      const glass=packet.parts.find(q=>q.id==='urbanGlass')
      assert(glass&&glass.p.length>=stats.chords*12)
      stats.glass+=glass.p.length/12
    }
    stats.plans++
  }
}
assert.equal(stats.plans,1)
console.log(stats)
