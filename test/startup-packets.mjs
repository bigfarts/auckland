// Run after updating guide.js, freeways.js or iron.js. No network or GPU.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {prepareSurvey,published} from '../src/auckland/published.js'
import * as decoder from '../src/auckland/packet-reader.js'

const opts=new URLSearchParams(),tick=()=>new Promise(done=>setImmediate(done))
const ready=Promise.resolve(decoder)
const dir=new URL('../Auckland-data/',import.meta.url)
const read=path=>readFileSync(new URL(path,dir))
const keys=['guide','freeways','iron']
const names=Object.fromEntries(keys.map(key=>[key,decoder.packet(key).file]))
for(const path of ['__proto__','constructor','skyline','guide/0','../iron','sheets/-1_8']){
  assert.equal(decoder.packet(path),undefined)
}

const calls=[]
let failure
globalThis.location={hostname:'bigfarts.github.io',pathname:'/auckland/'}
globalThis.window=new EventTarget()
const connection={saveData:false}
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{connection}})
globalThis.fetch=async(url,init)=>{
  const file=url.slice(url.indexOf('Auckland-data/')+'Auckland-data/'.length)
  calls.push([file,init.cache])
  assert.equal(init.credentials,'omit')
  assert.equal(init.referrerPolicy,'no-referrer')
  if(file==='skyline.js')return new Response('globalThis.loadAuckland("skyline","ok");')
  if(file.endsWith('.bin')&&failure)return failure(file,init.signal)
  return new Response(read(file))
}

prepareSurvey(opts,ready)
await tick()
assert.deepEqual(calls,[
  ['skyline.js','default'],[names.freeways,'default'],[names.guide,'default']
])
assert.equal(await published('skyline'),'ok')
for(const key of keys){
  const data=await published(key)
  assert.ok(data instanceof Blob)
  // Include all labels, all float bit patterns, and every vertex channel.
  const original=read(key+'.js').toString('ascii').trim()
  const prefix='globalThis.loadAuckland("'+key+'","'
  assert.ok(original.startsWith(prefix)&&original.endsWith('");'))
  const expected=gunzipSync(Buffer.from(original.slice(prefix.length,-3),'base64'))
  assert.ok(expected.equals(new Uint8Array(await data.arrayBuffer())),
    'Stale '+key+' network copy. Run node scripts/auckland/pack-opening.mjs')
}
assert.equal(calls.length,4)
assert.deepEqual(calls.pop(),[names.iron,'default'])
calls.length=0

// An absent or damaged copy goes through the original, bounded retry.
// A partial read, an extra byte, or a bad digest can never reach a decoder.
connection.saveData=true
prepareSurvey(opts,ready)
await tick()
assert.equal(calls.length,0)
for(const corrupt of [
  ()=>new Response(null,{status:404}),
  file=>new Response(read(file).subarray(0,192)),
  file=>new Response(Buffer.concat([read(file),Buffer.of(1)])),
  file=>{const data=read(file);data[113]^=4;return new Response(data)}
]){
  failure=corrupt
  assert.ok(await published('guide')===read('guide.js').toString('ascii').split('"')[3])
  assert.deepEqual(calls.splice(0),[[names.guide,'default'],['guide.js','reload']])
}
failure=()=>new Response(null,{status:429,headers:{'Retry-After':'14'}})
await assert.rejects(published('iron'),/429/)
assert.deepEqual(calls.splice(0),[[names.iron,'default']])

// An optional module can be unavailable or slow. Use the ordinary
// script immediately after the short deadline and never fetch twice.
for(const optional of [Promise.resolve(null),new Promise(()=>{})]){
  prepareSurvey(opts,optional)
  assert.equal(typeof await published('guide'),'string')
  assert.deepEqual(calls.splice(0),[['guide.js','default']])
}

// An adopted transfer still belongs to the opening group.
connection.saveData=false
failure=(_,signal)=>new Promise((_,reject)=>{
  signal.addEventListener('abort',()=>reject(signal.reason))
})
prepareSurvey(new URLSearchParams('outlook=0'),ready)
const active=published('guide')
await tick()
window.dispatchEvent(new Event('walk-load-failure'))
await assert.rejects(active,{name:'AbortError'})
assert.deepEqual(calls.splice(0),[[names.guide,'default']])
console.log('Pages compact surveys match all three scripts. Retry, cancellation and opt-outs passed.')
