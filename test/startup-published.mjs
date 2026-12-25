// Exercise the Pages launch without a network, renderer or worker.
import assert from 'node:assert/strict'
import {hosted,prepareSurvey,published} from '../src/auckland/published.js'
import {reserveDevice,takeDevice} from '../src/webgpu/device.js'

const opts=new URLSearchParams(),tick=()=>new Promise(ok=>setImmediate(ok))
const calls=[]
let delay=false,limited=false,closed=0
// The portable reader and unrelated static sites never take this path.
// The helper can also be imported by survey workers and Node without a DOM.
assert.equal(hosted(),false)
prepareSurvey(opts)
globalThis.location={protocol:'file:',hostname:'',pathname:'/Auckland.html'}
prepareSurvey(opts)
globalThis.location={hostname:'bigfarts.github.io',pathname:'/some-other-project/'}
prepareSurvey(opts)
globalThis.window=new EventTarget()
globalThis.location={hostname:'localhost',pathname:'/auckland/'}
globalThis.isSecureContext=true
const connection={saveData:false}
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{connection}})
globalThis.fetch=async(url,init)=>{
  const key=url.split('/').at(-1).slice(0,-3)
  calls.push(key)
  assert.equal(init.credentials,'omit')
  assert.equal(init.referrerPolicy,'no-referrer')
  assert.equal(init.cache,'default')
  if(delay)return new Promise((_,fail)=>init.signal.addEventListener('abort',()=>{
    closed++
    fail(init.signal.reason)
  }))
  if(limited)return new Response(null,{status:429,headers:{'Retry-After':'20'}})
  return new Response('globalThis.loadAuckland("'+key+'","'+key+'");')
}

prepareSurvey(opts)
location.hostname='bigfarts.github.io'
connection.saveData=true
prepareSurvey(opts)
connection.saveData=false
assert.equal(calls.length,0)
await assert.rejects(reserveDevice(),{unavailable:true})
navigator.gpu={requestAdapter:async()=>null}
await assert.rejects(reserveDevice(),{unavailable:true})
let made=0,gone=0
const device={destroy(){gone++}}
navigator.gpu.requestAdapter=async({powerPreference})=>{
  assert.equal(powerPreference,'high-performance')
  return {features:new Set(['float32-filterable']),requestDevice:async opts=>{
    assert.deepEqual(opts.requiredFeatures,['float32-filterable'])
    made++
    return device
  }}
}
const release=await reserveDevice()
assert.equal(await takeDevice(),device)
release()
assert.deepEqual([made,gone],[1,0])
const cancel=await reserveDevice()
cancel()
assert.deepEqual([made,gone],[2,1])

// At most one small index, then the two common large packets.
prepareSurvey(opts)
assert.deepEqual(calls,['skyline'])
await tick()
assert.deepEqual(calls,['skyline','freeways','guide'])
for(const key of ['guide','skyline','freeways'])assert.equal(await published(key),key)
assert.deepEqual(calls.splice(0),['skyline','freeways','guide'])

// Already loading the app when coverage completes. No late second fetch.
prepareSurvey(opts)
await Promise.all(['guide','freeways','skyline'].map(published))
await tick()
assert.deepEqual(calls.splice(0),['skyline','guide','freeways'])
prepareSurvey(new URLSearchParams('outlook=0'))
await tick()
await Promise.all(['guide','freeways'].map(published))
assert.deepEqual(calls.splice(0),['guide','freeways'])

limited=true
prepareSurvey(opts)
await tick()
await assert.rejects(published('skyline'),/429/)
assert.deepEqual(calls.splice(0),['skyline'])
limited=false

// A failed import, away navigation or failed startup after adoption
// aborts every active prefetch. A later attempt has no stale promises.
delay=true
prepareSurvey(opts)
window.dispatchEvent(new Event('walk-load-failure'))
await tick()
assert.equal(closed,1)
prepareSurvey(opts)
const active=published('skyline')
window.dispatchEvent(new Event('pagehide'))
await assert.rejects(active,{name:'AbortError'})
assert.equal(closed,2)
delay=false
assert.equal(await published('skyline'),'skyline')
assert.deepEqual(calls,['skyline','skyline','skyline'])
console.log('Pages GPU check, survey handoff, cancellation, rate limits and opt-outs passed')
