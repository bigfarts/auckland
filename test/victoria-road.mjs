// node test/victoria-road.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {identityPages} from '../src/auckland/architecture-identity-data.js'
import {openVictoria} from '../src/auckland/architecture-victoria.js'
import {Region,within} from '../src/auckland/world.js'

const read=k=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+k+'/1_-1.js','utf8').split('"')[3],'base64'))
const raw=read('sheets'),roof=read('roofs')
const records=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
const id=3972700,source=records.b.find(r=>r[0]===id)
assert.deepEqual(source[1],[388,3150,678,3264,632,3371,344,3262])
assert.equal(records.d.filter(([x,z])=>within(source[1],x,z,.1)).length,0)
assert(!identityPages['1_-1'].sites.some(s=>s.source[0]===id))

function retains(edit){
  const objects=structuredClone(records)
  const r=objects.b.find(q=>q[0]===id)
  edit(objects,r)
  openVictoria(objects)
  return objects.b.includes(r)
}
assert(!retains(()=>{}))
for(const i of [2,3,4,5,6,7,8])assert(retains((o,r)=>r[i]++))
assert(retains((o,r)=>r[1][0]++))
assert(retains((o,r)=>r[9]='Revised'))
assert(retains((o,r)=>r[13]=[85,415,3215,9,7,13]))
assert(retains(o=>o.d.push([49,324])))
for(const way of [52975404,1162801731,1209038681])assert(retains(o=>o.r.find(q=>q[0]===way)[7][0]++))
for(const roofs of [null,roof]){
  const s=unpackSheet(raw,false,roofs)
  assert(!s.b.some(r=>r[0]===id))
  assert(s.b.some(r=>r[0]===3972696))
  const world=new Region()
  world.tiles.set('1_-1',s)
  for(const [x,z] of [[1240,-881],[1251,-876],[1260,-873]]){
    assert(within(source[1],x-1200,z+1200,.1))
    assert(!world.blocked(x,z,.18))
  }
}
const out=read('outlook'),at=16+14*out.readUInt32LE(8)
const n=out.readUInt32LE(at),size=out.readUInt32LE(at+4)
const p=out.subarray(at+8,at+8+16*n+size)
const retired=()=>registeredBuildings(1,-1,p,n,size,null)?.find(e=>e.first===22869)
const skip=retired()
assert.equal(skip.end,22942)
assert.equal(skip.r,null)
p[22869]^=1
assert(!retired())
console.log('Victoria Street West, current routes, archive guards and 73 historical vertices checked')
