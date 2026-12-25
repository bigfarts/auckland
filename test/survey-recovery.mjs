// node test/survey-recovery.mjs
// With the local server running, set URL to include a real WebGPU check.
import assert from 'node:assert/strict'
import {localSurvey,readLocal} from '../src/auckland/local-survey.js'
import {Outlook} from '../src/auckland/outlook.js'

const path='outlook/8_5',file='/Auckland-data/'+path+'.bin'
const prior=globalThis.fetch
try{
  let calls=0
  globalThis.fetch=async (url,{signal,cache})=>{
    assert.equal(url,file)
    assert.equal(cache,calls?'reload':'default')
    assert(!signal?.aborted)
    if(++calls===1)throw new TypeError('reset')
    if(calls===2)return {ok:true,arrayBuffer:async()=>{throw new TypeError('interrupted body')}}
    return new Response('complete')
  }
  assert.equal(new TextDecoder().decode(await localSurvey(file,path)),'complete')
  assert.equal(calls,3)
  // Forward each result to a different worker immediately. One shared
  // transport read must not share a detachable ArrayBuffer.
  const pending=new Map()
  calls=0
  const body=Uint8Array.of(1,2,255,3)
  globalThis.fetch=async()=>{
    calls++
    return {ok:true,arrayBuffer:async()=>body.buffer,blob:()=>assert.fail('raw data must not consume Blob storage')}
  }
  const streams=Array.from({length:3},()=>readLocal(pending,path,file).then(bytes=>
    structuredClone(bytes,{transfer:[bytes.buffer]})))
  assert.equal(pending.size,1)
  for(const result of await Promise.all(streams))assert.deepEqual([...result],[1,2,255,3])
  assert.equal(calls,1)
  assert.equal(pending.size,0)
  assert.equal(body.byteLength,0)
  for(const [status,retries,after] of [[503,2],[408,2],[404,0],[429,0,'10']]){
    calls=0
    globalThis.fetch=async()=>{
      calls++
      return new Response(null,{status,headers:after?{'Retry-After':after}:{}})
    }
    await assert.rejects(()=>readLocal(pending,path,file),new RegExp('response '+status))
    assert.equal(pending.size,0)
    assert.equal(calls,retries+1)
  }
}finally{globalThis.fetch=prior}

// Use the actual planner. An exhausted read is allowed back in the next
// eligible region, while a worker geometry failure stays quarantined.
const began=[]
const state=Object.assign(Object.create(Outlook.prototype),{
  x:Infinity,z:Infinity,n:2,quality:1,sight:1450,solid:0,vectorSize:0,info:{},
  available:new Set(['8_5','9_5']),tiles:new Map(),pending:new Set(),
  failed:new Set(['8_5','9_5']),retryReads:new Map([['8_5',Infinity]]),
  begin(id){began.push(id);this.pending.add(id)}
})
state.plan(10700,6360)
assert.deepEqual(began,[])
state.retryReads.set('8_5',-1)
state.plan(-3150,-660)
assert.deepEqual(began,[])
state.plan(10700,6360)
assert.deepEqual(began,['8_5'])
assert.deepEqual([...state.failed],['9_5'])
assert.equal(state.retryReads.size,0)
console.log('Local fetch, interrupted body, status codes, cooldown and return visit passed')

if(process.env.URL){
  const url=new URL(process.env.URL)
  assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname))
  url.search='?debug&q=2&traffic=still&trains=still&here=10628.18,7075.4,-2.905103,.16967'
  const {chromium}=await import('playwright-core')
  const browser=await chromium.launch({channel:'chrome',headless:true,args:[
    '--enable-gpu','--ignore-gpu-blocklist','--disable-webgl'
  ]})
  try{
    const page=await browser.newPage({viewport:{width:1168,height:768}})
    page.setDefaultTimeout(120000)
    const cuts=new Map(),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.text().includes('Could not prepare the view of '))errors.push(m.text())})
    await page.route('**/Auckland-data/outlook/*.bin',async route=>{
      const name=route.request().url()
      if(cuts.has(name))cuts.set(name,cuts.get(name)+1)
      else if(cuts.size<3){
        cuts.set(name,1)
        return cuts.size===2?route.fulfill({status:503,body:''}):route.abort('connectionreset')
      }
      await route.continue()
    })
    await page.goto(url.href,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.pilot&&region.horizon.outlook.tiles.size>=3)
    const names=[...cuts.keys()].map(uri=>uri.split('/').pop().split('.')[0])
    assert.equal(names.length,3,'Expected the binary dev server')
    await page.waitForFunction(ids=>ids.every(id=>region.horizon.outlook.tiles.has(id)),names)
    assert.deepEqual([...cuts.values()],[2,2,2])
    assert.deepEqual(await page.evaluate(()=>[...region.horizon.outlook.failed]),[])
    assert.deepEqual(errors,[])
    console.log('Recovered all three interrupted live WebGPU pages',names)
  }finally{await browser.close()}
}
