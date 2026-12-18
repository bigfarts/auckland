import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Archive} from '../src/auckland/archive.js'
import {reefSheets} from '../src/auckland/shore-relation-index.js'
import {Stream} from '../src/auckland/stream.js'
import {ShoreMap} from '../src/auckland/water-coast.js'
import {ShoreGrid,shorePosts} from '../src/auckland/water-shore-grid.js'
import {within} from '../src/auckland/world.js'
import {district} from './district.mjs'

const base=new URL('../',import.meta.url)
const raw=readFileSync(new URL('Auckland-data/reefs.js',base),'utf8')
assert(raw.startsWith('globalThis.loadAuckland("reefs","')&&raw.trim().endsWith('");'))
const pages=JSON.parse(gunzipSync(Buffer.from(raw.split('"')[3],'base64')).toString())
assert.deepEqual(new Set(Object.keys(pages)),reefSheets)
let polygons=0,holes=0
const records=new Set()
for(const rows of Object.values(pages))for(const [code,id,ring,inner=[]] of rows){
  assert(code>=0&&code<6&&Number.isInteger(id))
  records.add(id)
  polygons++
  holes+=inner.length
  for(const p of [ring,...inner]){
    assert(p.length>=8&&!(p.length%2))
    assert.deepEqual(p.slice(0,2),p.slice(-2))
    assert(p.every(t=>Number.isInteger(t)&&t>=-40&&t<=12040))
  }
}
assert(records.size>=160&&holes>100)

// A local script envelope can be absent in an older offline survey.
// Load two adjacent sheets in parallel, with and without the index.
for(const [missing,missingLedges] of [[false,false],[true,true],[false,true]]){
  const archive=new Archive()
  const old=globalThis.document
  let requests=0
  globalThis.document={
    baseURI:base.href,
    createElement:()=>({dataset:{},remove(){}}),
    head:{appendChild(el){
      queueMicrotask(()=>{
        if(missingLedges&&el.dataset.aucklandData.startsWith('ledges/'))return el.onerror()
        if(el.dataset.aucklandData==='reefs'){
          requests++
          if(missing)return el.onerror()
        }
        const source=readFileSync(new URL(el.src),'utf8').split('"')
        document.currentScript=el
        globalThis.loadAuckland(source[1],source[3])
        document.currentScript=null
      })
    }}
  }
  try{
    const pages=await Promise.all([archive.load(7,-1),archive.load(8,-1)])
    assert.equal(requests,1)
    for(const s of pages){
      assert.equal(!!s.reefs,!missing)
      if(s.i===7)assert.equal(!!s.ledges,!missingLedges)
      if(missing)continue
      // Worker rollovers must not consume the copy on the main thread.
      const send=()=>Stream.prototype.sendSheet.call({light:{}},{
        postMessage(value,transfer){
          const sheet=structuredClone(value,{transfer})
          assert(sheet.reefs.some(r=>r[1]===12822108))
          if(s.i===7){
            assert.equal(!!sheet.ledges,!missingLedges)
            if(sheet.ledges)assert(sheet.ledges[0].field.some(v=>v>>6))
          }
        }
      },s)
      send();send()
    }
  }finally{
    if(old===undefined)delete globalThis.document
    else globalThis.document=old
  }
}

// St Heliers crosses two pages. Both halves must seed shallow sand.
const {area,world}=district()
const coast=new ShoreMap(),grid=new ShoreGrid()
coast.worker={postMessage(data,transfer){
  const packet=structuredClone(data,{transfer})
  const pixels=grid.draw(packet)
  coast.complete({...packet,pixels,active:grid.active})
}}
for(const [x,z] of [[9410,-506],[9658,-584]]){
  area(x,z)
  coast.move(world,x,z)
  const i=(x-coast.x)/2+(shorePosts-1)/2
  const j=(z-coast.z)/2+(shorePosts-1)/2
  assert(coast.active)
  assert.equal(coast.types[j*shorePosts+i],8)
  assert(coast.texture.image.data[4*(j*shorePosts+i)+2]>202)
}

// Use a real interior ring in the Lion Rock relation. The vegetation
// island stays unclassified by the volcanic face around it.
const [code,,ring,inner]=pages['-22_8'].find(r=>r[1]===14218600)
const n=shorePosts,bed=new Float32Array(n*n).fill(-1),types=new Uint8Array(n*n)
const areas=[[-640,-320,ring,code,inner]]
grid.draw({bed,types,areas,exposed:false})
let protectedPoints=0,coastalPoints=0
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=640+i*2,z=320+j*2
  if(!within(ring,x,z,.1))continue
  if(inner.some(p=>within(p,x,z,.1))){
    assert.equal(types[j*n+i],0)
    protectedPoints++
  }else{
    assert.equal(types[j*n+i],11)
    coastalPoints++
  }
}
assert(protectedPoints>300&&coastalPoints>1000)
console.log({sheets:reefSheets.size,relations:records.size,polygons,holes,protectedPoints,coastalPoints})
