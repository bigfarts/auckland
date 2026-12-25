// node test/garage-roofs.mjs [--all]
// Verify all encoded spans. --all decodes the street survey and emits
// walking meshes at every level for all of the low roofs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {garageFacetPage,readCellFaces} from '../src/auckland/architecture-cell-facets.js'
import {shedFaces,shedBaseStamps} from '../src/auckland/architecture-garage-roof-data.js'
import {pitchStamp} from '../src/auckland/architecture-hips.js'
import {applyFacets} from '../src/auckland/architecture-facet-plan.js'
import {shapeHash} from '../src/auckland/architecture-clearance.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {archived,owner} from '../scripts/auckland/roof-halls-mesh.mjs'
import {previous} from '../scripts/auckland/roof-spans.mjs'
import {roofChecks} from '../scripts/auckland/roof-facet-mesh.mjs'
import {encodeFaces} from '../scripts/auckland/roof-cell-table.mjs'

const audit=process.argv.includes('--all')
const input=JSON.parse(readFileSync('scripts/auckland/garage-roofs.json'))
const expected=Object.entries(input.grid).flatMap(([key,ids])=>ids.map(id=>[key,id]))
const ridges=JSON.parse(readFileSync('scripts/auckland/garage-ridges.json'))
for(const [key,ids] of Object.entries(ridges.grid)){
  for(const id of ids)expected.push([key,id])
}
for(const [tile,pairs] of Object.entries(input.returns)){
  assert.match(input.current[tile],/^[a-f0-9]{64}$/)
  expected.push(...pairs)
}
const seen=new Map()
const {world,get,area}=district()
const {walk}=roofChecks(world)
let portals=0,meshes=0,oldPitch=0
for(const [key,source] of Object.entries(shedFaces)){
  const [i,j]=key.split('_').map(Number),page=garageFacetPage(i,j)
  assert.equal(encodeFaces(page),source)
  assert.throws(()=>readCellFaces(source.slice(0,-4)),/Truncated/)
  const inspect=audit||key in shedBaseStamps||page.length>9
  const {p,n,size}=archived(key)
  assert.deepEqual(page.slice(0,2),[n,size])
  const checked=inspect?previous(i,j,p,n,size):[]
  const s=inspect?get(key):null
  let shell
  if(inspect){
    const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/sheets/'+key+'.js','utf8').split('"')[3],'base64'))
    shell=unpackSheet(raw)
    const original=shedFaces[key]
    try{
      delete shedFaces[key]
      const plain=unpackSheet(raw)
      const testPage=garageFacetPage(i,j,false)
      assert.equal(testPage,undefined)
      for(const [,,,record] of page.slice(2)){
        const r=plain.b.find(r=>r[0]===record[0])
        assert(r&&!r[12]?.length)
      }
      shedFaces[key]=original
      const prior=garageFacetPage(i,j,false)
      for(const [,,,record,stamp] of prior.slice(2)){
        const r=plain.b.find(r=>r[0]===record[0])
        assert.equal(pitchStamp(r),stamp)
        for(const pos of [2,3,4,6,7]){
          const stale=r.slice()
          stale[pos]++
          const before=structuredClone(stale)
          applyFacets(i,j,[stale],prior)
          assert.deepEqual(stale,before)
        }
        const moved=structuredClone(r)
        moved[1][0]++
        applyFacets(i,j,[moved],prior)
        assert(!moved[12]?.length)
        applyFacets(i,j,[r],prior)
        assert.deepEqual(r[12],record[12])
      }
    }finally{shedFaces[key]=original}
  }
  for(const [first,count,digest,record,stamp] of page.slice(2)){
    const [id,ring,,wall,peak,,kind,floors]=record
    assert(!seen.has(id))
    seen.set(id,key)
    assert.equal(ring.length,8)
    assert.equal(kind,9)
    assert.equal(floors,1)
    assert(wall>=21&&peak<=46&&wall<=peak)
    assert.equal(record[12][0],-32768)
    assert.equal(shapeHash(p,n,first,count),digest)
    if(!inspect)continue
    const found=checked.filter(q=>q.first<first+count&&q.end>first)
    assert.equal(found.length,1)
    assert.equal(found[0].r[0],id)
    assert.equal(found[0].first,first)
    assert.equal(found[0].end,first+count)
    assert.deepEqual(found[0].r[12],record[12])
    for(const sheet of [shell,s]){
      const r=sheet.b.find(r=>r[0]===id)
      assert.deepEqual(r.slice(0,5),record.slice(0,5))
      assert.deepEqual(r[12],record[12])
    }
    if(shedBaseStamps[key]?.[id]){
      oldPitch++
      const plain=garageFacetPage(i,j,false).find(q=>q[3]?.[0]===id)
      assert.notEqual(plain[4],stamp)
      assert.equal(garageFacetPage(i,j).find(q=>q[3]?.[0]===id)[4],stamp)
      p[first]^=1
      assert(!previous(i,j,p,n,size).some(q=>q.r?.[0]===id))
      p[first]^=1
    }
    const m=owner(s,s.b.find(r=>r[0]===id))
    area(m.x,m.z,165)
    const f=frontage({region:world},m)
    assert.equal(f.period,'shed')
    const y=openingHeight(m,edges(corners(ring,s)))
    for(const portal of [f.garage,f.service,f.door])if(portal){
      const {x,z,w,nx,nz}=portal
      for(let t=-4;t<=4;t++){
        const height=y(x+nz*t*w/8,z-nx*t*w/8)
        assert(height-portal.y>=1.99,'Obstructed opening '+id)
      }
      portals++
    }
    const h=y(m.x,m.z)
    assert(Number.isFinite(h))
    const probe=[[m.x-s.x,m.z-s.z,h+record[2]*.1]]
    for(const level of [0,1,2]){
      const errors=walk(m,probe,level)
      assert(errors.every(Number.isFinite)&&errors[0]<.25,'Unexpected roof centre '+id+' at '+level+' '+errors[0])
      meshes++
    }
  }
}
assert.equal(seen.size,expected.length)
for(const [key,id] of expected)assert.equal(seen.get(id),key)
assert.equal(oldPitch,Object.values(shedBaseStamps).reduce((n,q)=>n+Object.keys(q).length,0))
console.log({sheets:Object.keys(shedFaces).length,profiles:seen.size,oldPitch,portals,meshes})
