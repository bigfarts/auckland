// Run with node test/architecture-institutions.mjs. Compare the unmodified
// source to the same archive decode used by the renderer and district worker.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {institutionPages} from '../src/auckland/architecture-institution-data.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {applyInstitution,institutionUse} from '../src/auckland/architecture-institution-use.js'
import {publicShell} from '../src/auckland/architecture-public-data.js'
import {serviceRole} from '../src/auckland/architecture-service-plan.js'
import {commercialUse} from '../src/auckland/architecture-retail-use.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {apartmentProfile} from '../src/auckland/architecture-apartment-plan.js'
import {dwelling} from '../src/auckland/architecture-front.js'
import {pathBounds} from '../src/auckland/world.js'

function read(path){
  const url=new URL('../Auckland-data/'+path+'.js',import.meta.url)
  return existsSync(url)?gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64')):null
}

const seen=new Map(),classes={}
let protectedCount=0
for(const [key,entries] of Object.entries(institutionPages)){
  const [i,j]=key.split('_').map(Number)
  const raw=read('sheets/'+key)
  const source=JSON.parse(raw.subarray(raw.length-raw.readUInt32LE(16))).b
  const s=unpackSheet(raw,false,read('roofs/'+key))
  const actual=new Map(s.b.map(r=>[r[0],r]))
  const before=new Map(source.map(r=>[r[0],r]))
  for(const [id,stamp,kind,use] of entries){
    const r=actual.get(id),q=before.get(id)
    assert(r&&q,'Missing '+id)
    assert.equal(q[6],kind)
    assert.equal(structureStamp(q),stamp)
    assert(!publicShell(q)&&!commercialUse(q)&&!serviceRole(id),'Dedicated '+id)
    assert(!seen.has(id),'Duplicate '+id)
    seen.set(id,use)
    classes[kind]=(classes[kind]||0)+1
    assert.equal(r[6],7)
    assert.equal(institutionUse(r),use)
    assert.equal(r[9]||'',q[9]||'')
    assert(!dwelling(r))
    const m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)}
    const p=apartmentProfile(m,profile(m))
    assert(!p.residential&&!p.hall,'Residential or retail '+id)
    // The overview can predate the classification and contain a synthetic
    // swatch rather than a title. Verify this removal and the stale guard.
    const moved=q.slice()
    moved[9]=[0x0044ff,0,13]
    const untouched=JSON.stringify(moved)
    applyInstitution(i+1,j,[moved])
    assert.equal(JSON.stringify(moved),untouched)
    const old=q.slice()
    old[9]=[0xeeeeee,0,13]
    applyInstitution(i,j,[old])
    assert.equal(old[6],7)
    assert.equal(institutionUse(old),use)
    assert.equal(old[9],'')
    const once=JSON.stringify(old)
    applyInstitution(i,j,[old])
    assert.equal(JSON.stringify(old),once)
    for(const part of [1,2,11]){
      const stale=structuredClone(q)
      if(part===1)stale[1][0]++
      if(part===2)stale[2]++
      if(part===11)(stale[11]??=[]).push([1,2,3,4,5,6])
      const untouched=JSON.stringify(stale)
      applyInstitution(i,j,[stale])
      assert.equal(JSON.stringify(stale),untouched)
      assert.equal(institutionUse(stale),'')
    }
  }
  const control=source.filter(r=>publicShell(r)||commercialUse(r)||serviceRole(r[0]))
  const expected=JSON.stringify(control)
  applyInstitution(i,j,control)
  assert.equal(JSON.stringify(control),expected)
  protectedCount+=control.length
}
assert(protectedCount>0)
// The surveyed outdoor swimming pools lie inside an education campus.
// Neither should re-enter the facade collection as a classroom.
for(const id of [4069641,4069643])assert(!seen.has(id))
assert.equal(seen.get(3926865),'school')
assert.equal(seen.get(3926812),'school')
assert.equal(seen.get(-1186692627),'library')
assert.equal(seen.get(3926863),'theatre')
assert.equal(seen.get(3926810),'gymnasium')
console.log({pages:Object.keys(institutionPages).length,corrected:seen.size,classes,protectedCount})

if(process.argv.includes('--geometry')){
  const {district}=await import('./district.mjs')
  const {District}=await import('../src/auckland/batch.js')
  const {corners,edges}=await import('../src/auckland/roofs.js')
  const {withSeed}=await import('../src/mesh.js')
  const {hash}=await import('../src/auckland/world.js')
  const {commercial}=await import('../src/auckland/architecture-commercial.js')
  const {roofColour}=await import('../src/auckland/homes.js')
  const {blocks}=await import('../src/auckland/outlook-build.js')
  const {world,get,area}=district()
  const triangles=[0,0,0],facades={},materials={}
  let horizon=0
  for(const [key,entries] of Object.entries(institutionPages)){
    const s=get(key)
    for(const [id] of entries){
      const r=s.b.find(q=>q[0]===id)
      const {x,z}=pathBounds(r[1],.1,s.x,s.z)
      area(x,z,160)
      const m=[...world.houses(x,z,76,true)].find(q=>q.id===id)
      assert(m,'Missing street block '+id)
      for(let level=0;level<3;level++){
        const b=new District(world,x-30,z-30,60,level,1)
        const ring=corners(r[1],s),walls=edges(ring)
        withSeed(hash(x,z,id),()=>commercial(b,m,ring,walls,r[2]*.1,null,roofColour(r[5])))
        const {parts}=b.finish()
        assert(parts.length,'Empty street block '+id)
        for(const p of parts){
          assert(p.p.every(Number.isFinite)&&p.u.every(Number.isFinite),'Invalid geometry '+id)
          assert(p.i.length%3===0&&p.i.every(q=>3*q<p.p.length),'Bad triangle '+id)
          triangles[level]+=p.i.length/3
          if(!level)materials[p.id]=(materials[p.id]||0)+p.i.length/3
        }
      }
      const city=blocks([[s.i,s.j,[r]]])
      assert(city&&city.index.length%3===0&&city.index.every(i=>3*i<city.position.length))
      horizon+=city.index.length/3
      const types=new Set()
      for(let k=3;k<city.colour.length;k+=4){
        const mode=city.colour[k]
        if(mode>=128&&mode<146)types.add(mode-128)
      }
      for(const t of types)facades[t]=(facades[t]||0)+1
    }
  }
  console.log({triangles,horizon,facades,materials})
}
