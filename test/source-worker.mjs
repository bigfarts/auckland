// node test/source-worker.mjs
// Exercise the native module retry in isolation, including the network
// budget and the requests the viewer must leave to the browser.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const scope='https://example.test/auckland/',events={},attempts=[],delays=[]
let active=0,peak=0,wait=false,queue=[]
async function fetch(r,options){
  attempts.push([r.url,options?.cache])
  active++
  peak=Math.max(peak,active)
  if(wait)await new Promise(done=>setImmediate(done))
  active--
  const status=queue.shift()??200
  if(!status)throw new TypeError('interrupted')
  return new Response('',typeof status==='number'?{status}:status)
}
const self={registration:{scope},addEventListener:(name,fn)=>{events[name]=fn}}
const setTimeout=(fn,ms)=>{delays.push(ms);setImmediate(fn)}
runInNewContext(readFileSync(new URL('../source-worker.js',import.meta.url),'utf8'),{self,fetch,setTimeout})
function dispatch(path,opts={}){
  const url=new URL(path,scope).href
  let response
  events.fetch({request:{url,method:'GET',headers:new Headers(),signal:new AbortController().signal,...opts},
    respondWith(value){response=value}})
  return response
}
for(const path of ['index.html','public/assets/a.jpg','Auckland-data/transport.js','../src/app.js',
  'https://elsewhere.test/auckland/src/main.js','survey-data/coverage.json','survey-data/x_y.bin','survey-data/1_2.bin.txt','src/map.css','src/scene.wasm','source-worker.js'])
  assert.equal(dispatch(path),undefined)
for(const options of [{method:'POST'},{mode:'navigate'},{headers:new Headers({Range:'bytes=0-3'})}])
  assert.equal(dispatch('src/app.js',options),undefined)
assert.equal(attempts.length,0)
queue=[503,0,{status:429,headers:{'Retry-After':'2'}},200]
assert.equal((await dispatch('src/auckland/a.js?x=1')).status,200)
assert.deepEqual(attempts.map(p=>p[1]),[undefined,'reload','reload','reload'])
assert.equal(new Set(attempts.map(p=>p[0])).size,1)
assert.equal(delays.length,3)
assert(delays[2]>=2000)
queue=[502,503,502,503]
assert.equal((await dispatch('vendor/three/three.module.js')).status,503)
assert.equal(attempts.length,8)
for(const status of [400,401,403,404,410,422,501]){
  queue=[status]
  assert.equal((await dispatch('src/auckland/chassis.json')).status,status)
}
queue=[{status:429,headers:{'Retry-After':'60'}}]
assert.equal((await dispatch('src/one.js')).status,429)
assert.equal(attempts.length,16)
wait=true
const results=await Promise.all(Array.from({length:150},(_,i)=>dispatch('src/f'+i+'.js')))
assert(results.every(r=>r.ok))
assert.equal(peak,24)
assert.equal(active,0)
assert.equal(attempts.length,166)
queue=[503,200]
assert.equal((await dispatch('survey-data/-2_0.bin')).status,200)
assert.equal(attempts.length,168)
console.log('Module retries, URL scope, bounded queue and fallback responses passed')
