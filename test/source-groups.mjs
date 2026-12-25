// node test/source-groups.mjs
// Exercise actual module-worker fetch directions recorded on a native
// launch. The parent is a window, each worker a separate module map.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const scope='https://example.test/auckland/'
const events={},timers=[],calls=[],lifecycle=[]
const self={registration:{scope},addEventListener:(key,f)=>{events[key]=f},
  async skipWaiting(){lifecycle.push('skip')},clients:{async claim(){lifecycle.push('claim')}}}
const setTimeout=(f,ms)=>ms>=30000?timers.push(f):setImmediate(f)
let policy,variant,age,error,version='one',status=200,date,redirected,broken,encoded,abort
async function fetch(r){
  calls.push(r.url)
  await new Promise(done=>setImmediate(done))
  if(error)throw error
  if(abort){
    abort=false
    throw new DOMException('Requester closed','AbortError')
  }
  const headers={'Cache-Control':policy||'max-age=600','Content-Type':r.url.endsWith('.json')?'application/json':'text/javascript'}
  if(variant)headers.Vary=variant
  if(age)headers.Age=age
  if(date)headers.Date=date
  if(encoded){
    headers['Content-Encoding']='gzip'
    headers['Content-Length']='124'
  }
  const response=new Response(version,{status,headers})
  if(redirected)Object.defineProperty(response,'redirected',{value:true})
  if(broken){
    broken=false
    response.arrayBuffer=async()=>{throw new TypeError('truncated body')}
  }
  return response
}
runInNewContext(readFileSync(new URL('../source-worker.js',import.meta.url),'utf8'),
  {self,fetch,setTimeout,Headers,Response})
for(const name of ['install','activate']){
  let task
  events[name]({waitUntil(p){task=p}})
  assert.ok(task)
  await task
}
assert.deepEqual(lifecycle,['skip','claim'])
const main='src/main.js',mod='src/auckland/world.js',worker='src/auckland/build-worker.js'
function get(clientId,path,opts={},resultingClientId=''){
  const request={url:scope+path,headers:new Headers(),signal:new AbortController().signal,method:'GET',
    destination:resultingClientId?'worker':path===main?'script':'worker',
    mode:resultingClientId?'same-origin':'cors',credentials:'same-origin',cache:'default',...opts}
  let response
  events.fetch({clientId,resultingClientId,request,respondWith(r){response=r}})
  return response
}
const read=async(...args)=>(await get(...args)).text()
const count=path=>calls.filter(q=>q===scope+path).length
await read('page',main)
assert.equal(await read('page',mod,{destination:'script'}),'one')
for(const id of ['left','right'])await read('page',worker,{},id)
assert.deepEqual(await Promise.all(['left','right'].map(id=>read(id,mod))),['one','one'])
assert.equal(count(mod),1)
const doc='src/auckland/quay-data.json'
encoded=true
const twins=await Promise.all(['left','right'].map(id=>get(id,doc,{destination:'json'})))
encoded=false
for(const r of twins){
  assert.equal(r.headers.get('Content-Type'),'application/json')
  assert(!r.headers.has('Content-Encoding')&&!r.headers.has('Content-Length'))
  assert.equal(await r.text(),'one')
}
assert.equal(count(doc),1)
// Shader and backend sources still participate in concurrent sharing
// and body retries. A later request uses the ordinary HTTP cache.
for(const path of ['src/wgsl/index.js','src/webgpu/programs.js?test=1']){
  broken=true
  const script=()=>read('page',path,{destination:'script'})
  assert.deepEqual(await Promise.all([script(),script()]),['one','one'])
  assert.equal(count(path),2)
  assert.equal(await script(),'one')
  assert.equal(count(path),3)
}
version='two'
for(const id of ['','other'])assert.equal(await read(id,mod),'two')
for(const options of [{cache:'reload'},{cache:'no-store'},{credentials:'omit'},{integrity:'other'},
  {headers:new Headers({'If-None-Match':'etag'})},{headers:new Headers({'Cache-Control':'no-cache'})},
  {headers:new Headers({Authorization:'test'})},{mode:'same-origin'}])assert.equal(await read('left',mod,options),'two')
assert.equal(await read('left',mod+'?version=2'),'two')

// A new document cannot inherit the previous document's sources.
// A delayed expiry from the previous load cannot flush the new one.
await read('next',main)
await read('next',worker,{},'new-worker')
assert.equal(await read('new-worker',mod),'two')
timers.shift()()
version='three'
assert.equal(await read('new-worker',mod),'two')
assert.equal(await read('left',mod),'three')
timers.shift()()
assert.equal(await read('new-worker',mod),'three')

// Private, revalidated, expiring or varying representations must
// reach their own fetch paths, even when two workers race for them.
await read('last',main)
for(const id of ['a','b'])await read('last',worker,{},id)
for(const [i,test] of [
  ['private, max-age=600'],['no-store'],['no-cache, max-age=60'],['max-age=0'],
  ['max-age=60',null,'50'],[null,'*'],[null,'Sec-Fetch-Dest'],
  [null,null,null,new Date(Date.now()-1200000).toUTCString()],[null,null,null,null,true]
].entries()){
  ;[policy,variant,age,date,redirected]=test
  const key=mod+'?policy='+i
  assert.deepEqual(await Promise.all([read('a',key),read('b',key)]),['three','three'])
  assert.equal(count(key),2)
}
policy=age=date=redirected=undefined
variant='Accept-Encoding'
status=404
assert.equal((await get('a',doc)).status,404)
status=200
assert.equal((await get('b',doc)).status,200)
assert.equal((await get('a',doc)).status,200)
assert.equal(count(doc),3)
error=new TypeError('temporary')
await assert.rejects(get('a',mod),TypeError)
error=null
assert.equal(await read('b',mod),'three')
// Preserve the retry policy when a transfer fails after its headers.
broken=true
const incomplete=mod+'?partial'
assert.deepEqual(await Promise.all([read('a',incomplete),read('b',incomplete)]),['three','three'])
assert.equal(count(incomplete),2)
status=429
const busy=mod+'?busy'
assert.equal((await get('a',busy)).status,429)
assert.equal(count(busy),4)
status=200
assert.equal(await read('a',busy),'three')

// The request that started a download may be cancelled independently.
abort=true
const stopped=mod+'?stop'
const [first,second]=await Promise.allSettled([
  read('a',stopped,{signal:AbortSignal.abort()}),read('b',stopped)
])
assert.equal(first.reason.name,'AbortError')
assert.equal(second.value,'three')
assert.equal(count(stopped),2)

// Replacing the document during an in-flight fetch must separate them.
const race=mod+'?race'
await Promise.all([read('a',race),read('current',main),read('current',race,{destination:'script'})])
assert.equal(count(race),2)

// A single unexpectedly large response still ends reuse, including previous hits.
version=new Uint8Array(18*1024*1024)
assert.equal((await (await get('current',mod+'?large')).arrayBuffer()).byteLength,version.byteLength)
version='four'
assert.equal(await read('current',race),'four')
// The first shared module must survive both startup graphs, even
// if the next module would exceed the total byte budget.
await read('visit',main)
await read('visit',worker,{},'mesher')
const common=mod+'?visit'
assert.equal(await read('visit',common,{destination:'script'}),'four')
const block=new Uint8Array(2*1024*1024)
version=block
await get('visit','src/wgsl/material.js',{destination:'script'})
await get('visit','src/webgpu/backend.js',{destination:'script'})
for(let i=0;i<10;i++)await get('visit',mod+'?window='+i,{destination:'script'})
for(let i=0;i<4;i++)await get('mesher',mod+'?worker='+i)
assert.equal(await read('mesher',common),'four')
assert.equal(count(common),1)
await get('mesher',mod+'?worker=4')
await get('visit',mod+'?worker=4',{destination:'script'})
assert.equal(count(mod+'?worker=4'),1)
const spill=mod+'?worker=5'
const overflow=await Promise.all([get('visit',spill),get('mesher',spill)])
for(const reply of overflow)assert.equal((await reply.arrayBuffer()).byteLength,block.byteLength)
assert.equal(count(spill),1)
version='five'
assert.equal(await read('mesher',spill),'five')
assert.equal(count(spill),2)
assert.equal(await read('mesher',common),'four')
assert.equal(count(common),1)

// A second worker can arrive after thousands of small imports.
// Bound retained entries without evicting the common window graph.
await read('another',main)
await read('another',worker,{},'outlook')
const early=mod+'?early',late=mod+'?late'
await read('another',early)
for(let i=0;i<2400;i++)await read('outlook',mod+'?leaf='+i)
assert.equal(await read('another',late),'five')
version='six'
assert.equal(await read('outlook',late),'six')
assert.equal(await read('outlook',early),'five')
assert.equal(count(early),1)
assert.equal(count(late),2)
await read('fresh',main)
assert.equal(await read('fresh',early),'six')
console.log('Native window and worker source sharing, reload and response isolation passed')
