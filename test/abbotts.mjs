// node test/abbotts.mjs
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
    const {source,courts,span:[first,count,,tint]}=site
    if(!courts)continue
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
    assert.deepEqual(source.slice(6,9),[6,1,0])
    assert.deepEqual(r.slice(6,9),[3,4,0])
    assert.deepEqual(r[1],site.outline)
    const {axis:[c,t],origin:[x,z]}=courts
    const pt=(u,v)=>[s.x+x+c*u-t*v,s.z+z+t*u+c*v]
    const roof=surfaceFacets(s,courts.vertices,courts.faces,c,t)
    assert(roof.steps.length>40&&roof.seams.length>100)
    assert(roof.faces.every(q=>q.det<-.0001&&Math.hypot(q.gx,q.gz)<.55))
    stats.faces+=roof.faces.length
    for(const [u,v,h] of [[33,25,13.92],[91,20,14.84],[159,30,14.84],[218,27,15.87],
      [33,54,2.23],[91,54,3.22],[159,54,3.22],[218,54,4.16],
      [5,51,3.13],[254,18,16.97],[306,20,17.03],[264,42,3.97]]){
      assert(Math.abs(roof.height(...pt(u,v))-r[2]*.1-h)<.01)
    }
    let floor=0
    for(const e of edges(corners(r[1],s))){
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
    // All archived address points remain inside the revised chamfer.
    for(const [x,z,number,street] of s.d){
      if(!within(source[1],x,z,.1))continue
      assert(within(r[1],x,z,.1))
      assert.equal(number+' '+street,'221 Abbotts Way')
      stats.addresses++
    }
    for(const v of [34,35,36,37,38]){
      assert(world.blocked(...pt(338-v,v),.29,q=>q.id===id))
      const [x,z]=pt(344-v,v)
      assert(within(source[1],x-s.x,z-s.z,.1))
      assert(!world.blocked(x,z,.29,q=>q.id===id))
    }
    const covered=[[73.23,44.55,2.83],[131.18,43.44,2.86],[199.7,44.91,3.82]]
    for(const [u,v] of covered){
      const [x,z]=pt(u,v)
      assert(within(source[1],x-s.x,z-s.z,.1))
      assert(!world.blocked(x,z,.29,q=>q.id===id))
      assert(world.blocked(...pt(u,v+1.2),.29,q=>q.id===id))
    }
    for(let level=0;level<=2;level++){
      const b=new District(world,m.x-.01,m.z-.01,.02,level,2)
      homes(b)
      const packet=b.finish()
      assert(packet.parts.length&&packet.parts.every(q=>q.p.every(Number.isFinite)))
      const beam=rays(covered.map(([u,v])=>pt(u,v)),'levels')
      for(const q of packet.parts)beam.mesh(q.p,q.i,b.ox,b.oz)
      const cover=beam.error()
      for(const [i,[,,h]] of covered.entries())assert(Math.abs(cover[i]-r[2]*.1-h)<.09)
      const glass=packet.parts.find(q=>q.id==='urbanGlass')
      assert(glass&&glass.p.length>=220*12)
      const covers=packet.parts.filter(q=>q.id==='panTiles'||q.id==='archDeck')
      assert.equal(covers.length,2)
      assert.equal(covers.reduce((n,q)=>n+q.i.length/3,0),roof.faces.length)
      assert(packet.parts.some(q=>q.id==='balustrade'))
      assert(packet.parts.reduce((n,q)=>n+q.i.length/3,0)<[46000,18000,7000][level])
    }
    stats.plans++
  }
}
assert.deepEqual(stats,{plans:1,faces:437,walls:108,addresses:48})
console.log(stats)
