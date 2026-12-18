// Exercise the optional correction groups without network access. The
// ordinary local test loads files directly, while Archive uses either
// injected scripts (desktop and static HTTP) or fetch (on Pages).
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import groups from '../src/auckland/terrain-footway-index.js'

const files=new Map()
for(const [id,bits] of Object.entries(groups)){
  const [i,j]=id.split('_').map(Number)
  const cells=[]
  for(let n=0;n<16;n++)if(bits&(1<<n))cells.push([4*i+(n&3),4*j+(n>>2)])
  const name='footways/'+id+'.js'
  const script=readFileSync(new URL('../Auckland-data/'+name,import.meta.url),'utf8')
  const data=script.split('"')[3]
  assert.equal(script.trim(),'globalThis.loadAuckland("'+id+'","'+data+'");')
  files.set(name,{cells,id,script,data})
}
const baseURI=new URL('../Auckland.html',import.meta.url).href
let calls=0,fail=false
globalThis.document={baseURI,createElement:()=>({dataset:{},remove(){}}),head:{
  appendChild(el){
    calls++
    queueMicrotask(()=>{
      const {id,data}=files.get(el.src.split('/Auckland-data/')[1])
      document.currentScript=el
      globalThis.loadAuckland(id,fail?'broken':data)
      document.currentScript=null
      el.onload?.()
    })
  }
}}
async function check({Archive}){
  const archive=new Archive()
  assert.equal(archive.footways(3000,3000),undefined)
  calls=0
  fail=false
  let count=0
  for(const {cells,id,data} of files.values()){
    const pending=archive.footways(...cells[0])
    for(const cell of cells)assert.equal(archive.footways(...cell),pending)
    const packet=await pending
    assert.equal(packet.group,id)
    assert.deepEqual(Buffer.from(packet.bytes),gunzipSync(Buffer.from(data,'base64')))
    assert.equal(archive.footways(...cells[0]),pending)
    count+=cells.length
  }
  assert.equal(calls,files.size)
  fail=true
  const missing=new Archive(),cell=files.values().next().value.cells[0]
  assert.equal(await missing.footways(...cell),undefined)
  assert.equal(await missing.footways(...cell),undefined)
  assert.equal(calls,files.size+1)
  return count
}
const local=await check(await import('../src/auckland/archive.js'))
globalThis.location={hostname:'bigfarts.github.io',pathname:'/auckland/'}
globalThis.fetch=async(url,options)=>{
  calls++
  assert(url.startsWith('https://raw.githubusercontent.com/bigfarts/auckland/main/Auckland-data/footways/'))
  assert.equal(options.credentials,'omit')
  return fail?{ok:false,status:404}:{ok:true,text:()=>files.get(url.split('/Auckland-data/')[1]).script}
}
const hosted=await check(await import('../src/auckland/archive.js?pages'))
assert.equal(local,hosted)
console.log('Footway loaders',{groups:files.size,local,hosted})
