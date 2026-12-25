// node test/occupied-buildings.mjs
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
import {occupiedPages,priorOccupancy} from '../src/auckland/architecture-occupied-data.js'
import {homes} from '../src/auckland/homes.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {apartmentProfile} from '../src/auckland/architecture-apartment-plan.js'
import {floorCount} from '../src/auckland/architecture-mall.js'
import {checkedPlant} from '../src/auckland/architecture-plant-check.js'
import {surveyTone} from '../src/auckland/architecture-colour.js'

const read=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {world,get,area}=district()
const stats={plans:0,packed:0,plant:0}
for(const [key,page] of Object.entries(occupiedPages)){
  const s=get(key),bare=unpackSheet(read('sheets/'+key))
  const buf=read('outlook/'+key),k=16+14*buf.readUInt32LE(8)
  const n=buf.readUInt32LE(k),size=buf.readUInt32LE(k+4),p=buf.subarray(k+8)
  assert.deepEqual([n,size],page.size)
  const rows=registeredBuildings(s.i,s.j,p,n,size)
  const used=new Set(outlook(buf).city.index)
  for(const {source,kind,levels,span:[first,count,,tint]} of page.sites){
    const id=source[0],r=s.b.find(row=>row[0]===id)
    assert.deepEqual(bare.b.find(row=>row[0]===id),r)
    const old=r.slice()
    old[6]=6
    old[7]=1
    assert.deepEqual(old,source)
    assert.deepEqual(previousTerrace(key,r),source)
    assert.deepEqual(priorOccupancy(r),source)
    assert.equal(surveyTone(r,s),surveyTone(source,s))
    for(const change of [q=>q[1][0]++,q=>q[3]++,q=>q[7]++,q=>q[9]='new',q=>q[13]=[4]]){
      const shifted=structuredClone(source),updated=structuredClone(r)
      change(shifted)
      change(updated)
      const test=[shifted]
      compactTerraces(s.i,s.j,test)
      assert.equal(test[0],shifted)
      assert(!priorOccupancy(updated))
    }
    const found=rows.filter(row=>row.first<first+count&&row.end>first)
    assert.equal(found.length,1)
    const row=found[0]
    assert.deepEqual(row.r,r.map((v,k)=>k===5?tint:v))
    for(let v=first;v<first+count;v++)assert(!used.has(v))
    assert.deepEqual(checkedPlant(r),checkedPlant(source))
    assert.deepEqual(checkedPlant(row.r),checkedPlant(source))
    if(checkedPlant(r))stats.plant++
    const mesh=blocks([[s.i,s.j,[row.r]]])
    assert(mesh.position.length&&mesh.position.every(Number.isFinite))
    stats.packed++

    const m={s,id,r,...pathBounds(r[1],.1,s.x,s.z)}
    area(m.x,m.z,220)
    const base=profile({...m,r:source})
    assert.equal(base.kind,6)
    assert.equal(base.form,7)
    const appearance=apartmentProfile(m,profile(m))
    assert.equal(appearance.kind,kind)
    assert(appearance.residential&&appearance.suite&&appearance.form!==7)
    assert.equal(floorCount(appearance,r[3]*.1,r[7]),levels)
    const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
    homes(b)
    const packet=b.finish()
    assert(packet.parts.length&&packet.parts.every(q=>q.p.every(Number.isFinite)))
    assert(packet.parts.some(q=>q.id==='urbanGlass'||q.id==='housePane'),id)
    stats.plans++
  }
}
assert.equal(stats.plans,22)
assert.equal(stats.plant,1)
console.log(stats)
