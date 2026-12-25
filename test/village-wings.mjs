// node test/village-wings.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds,within} from '../src/auckland/world.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {previousTerrace,compactTerraces} from '../src/auckland/architecture-compact-terraces.js'
import {spanPages} from '../src/auckland/architecture-span-data.js'
import {spanSite} from '../src/auckland/architecture-span.js'
import {surfaceFacets} from '../src/auckland/architecture-roof-survey.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {homes} from '../src/auckland/homes.js'

const read=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {world,get,area}=district()
const stats={plans:0,faces:0,walls:0,addresses:0}
for(const [key,page] of Object.entries(spanPages)){
  const s=get(key),bare=unpackSheet(read('sheets/'+key))
  const buf=read('outlook/'+key),k=16+14*buf.readUInt32LE(8)
  const n=buf.readUInt32LE(k),size=buf.readUInt32LE(k+4),p=buf.subarray(k+8)
  assert.deepEqual([n,size],page.size)
  const rows=registeredBuildings(s.i,s.j,p,n,size)
  const used=new Set(outlook(buf).city.index)
  for(const site of page.sites){
    const {source,village,span:[first,count,,tint]}=site
    if(!village)continue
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

    const corrupt=Buffer.from(p)
    corrupt[first]^=1
    assert(!registeredBuildings(s.i,s.j,corrupt,n,size)?.some(row=>row.r?.[0]===id))
    assert(!registeredBuildings(s.i,s.j,p,n,size+1)?.some(row=>row.r?.[0]===id))
    assert.deepEqual(source.slice(6,9),[7,2,0])
    assert.deepEqual(r.slice(6,9),[7,3,0])
    assert.deepEqual(r[1],source[1])
    assert.equal(source[10].length,2)
    assert(!r[10].length)
    assert.deepEqual(r[11],source[11])
    const {axis:[c,t],origin:[x,z]}=village
    const pt=(u,v)=>[s.x+x+c*u-t*v,s.z+z+t*u+c*v]
    const roof=surfaceFacets(s,village.vertices,village.faces,c,t)
    assert(roof.steps.length>100&&roof.seams.length>380)
    assert(roof.faces.every(q=>q.det<0&&Math.hypot(q.gx,q.gz)<(q.det<-.04?.69:1.1)))
    stats.faces+=roof.faces.length
    assert(Math.abs(Math.max(...roof.points.map(q=>q[1]))-55.54)<.0001)
    // Two close but non-parallel pitches meet beyond the survey
    // bounds. The high wing at the centre must be retained.
    for(const u of [7,8,9,10])assert(Math.abs(roof.height(...pt(u,12))-35.9-(.558*u+5.59))<.01)
    let floor=0
    const lines=[...edges(corners(r[1],s)),...edges(corners(r[11][0],s).reverse())]
    for(const e of lines){
      floor+=e.z*e.u-e.x*e.v
      const runs=roof.runs(e)
      let end=0
      for(const q of runs){
        assert(Math.abs(q.a-end)<.002)
        end=q.b
      }
      assert(Math.abs(e.w-end)<.002)
      stats.walls++
    }
    assert(Math.abs(floor+roof.faces.reduce((a,f)=>a+f.det,0))<.04)

    const m={s,id,r,...pathBounds(r[1],.1,s.x,s.z)}
    area(m.x,m.z,320)
    // The inner garden remains open.
    for(const [x,z,number,street] of s.d){
      if(!within(source[1],x,z,.1)||within(source[11][0],x,z,.1))continue
      assert(within(r[1],x,z,.1))
      assert.equal(number+' '+street,'221 Abbotts Way')
      stats.addresses++
    }
    const {o,axis:[a,d],posts}=village.port
    const over=(u,v)=>[s.x+o[0]+a*u-d*v,s.z+o[1]+d*u+a*v]
    const blocked=([x,z])=>world.blocked(x,z,.22,n=>n.id===id&&!insideArcade(n,x,z,.22,world))
    for(const [u,v] of posts)assert(blocked(over(u,v)))
    for(let v=-13;v<=1;v+=.2)assert(!blocked(over(5.3,v)))
    for(let u=-.4;u<11;u+=.2)assert(!blocked(over(u,-6)))
    assert(blocked(over(5.3,2.7)))
    assert(!blocked([s.x+973,s.z+355]))
    assert.equal(Object.values(village.raised).flat().length,15)
    const approach=[over(5,-6),over(7.5,-5),over(.8,-5)]
    for(let level=0;level<3;level++){
      const b=new District(world,m.x-.01,m.z-.01,.02,level,2)
      homes(b)
      const packet=b.finish()
      for(const part of packet.parts){
        assert(part.p.every(Number.isFinite)&&part.n.every(Number.isFinite)&&part.u.every(Number.isFinite))
        assert(part.i.every(x=>3*x<part.p.length))
      }
      // A tiny step within the portico skirt must not grow into
      // a freestanding wall extending up to the tall foyer roof.
      for(const {p} of packet.parts)for(let j=0;j<p.length;j+=3){
        const u=p[j]+b.ox-s.x-o[0],v=p[j+2]+b.oz-s.z-o[1]
        const x=a*u+d*v,z=a*v-d*u
        if(x>-.195&&x<10.84&&z> -12.89&&z<.39)assert(p[j+1]<41.59)
      }
      const beam=rays(approach,'levels')
      for(const q of packet.parts)beam.mesh(q.p,q.i,b.ox,b.oz)
      const cover=beam.error()
      assert(cover.every(h=>h>39.9&&h<41.55))
      const glass=packet.parts.find(q=>q.id==='urbanGlass')
      assert(glass&&glass.p.length>=200*12)
      const roofs=packet.parts.filter(q=>q.id==='panTiles'||q.id==='archDeck')
      assert.equal(roofs.reduce((n,q)=>n+q.i.length/3,0),roof.faces.length)
      assert(packet.parts.some(q=>q.id==='balustrade'))
      assert(packet.parts.reduce((n,q)=>n+q.i.length/3,0)<[60000,18000,7600][level])
    }
    stats.plans++
  }
}
assert.deepEqual(stats,{plans:1,faces:1116,walls:147,addresses:49})
console.log(stats)
