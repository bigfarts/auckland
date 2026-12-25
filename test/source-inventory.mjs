// node --experimental-vm-modules test/source-inventory.mjs
// Replay the local, static module trees against the actual service worker.
// Count module fetch events separately from network-facing fetch() calls.
// All responses here are same-origin, public, fresh and fully cacheable.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {posix} from 'node:path'
import {runInNewContext,SourceTextModule} from 'node:vm'

const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const graph=new Map()
function imports(path){
  if(!graph.has(path)){
    const text=source(path)
    const file=!path.endsWith('.json')&&new SourceTextModule(text,{identifier:path})
    const deps=!file?[]:file.moduleRequests?.map(v=>v.specifier)??file.dependencySpecifiers
    const files=deps.map(child=>posix.join(posix.dirname(path),child))
    graph.set(path,{files,bytes:Buffer.byteLength(text)})
  }
  return graph.get(path)
}

const scope='https://example.test/auckland/',events={},requests=new Map()
const self={registration:{scope},addEventListener:(key,f)=>{events[key]=f}}
async function fetch(request){
  const path=request.url.slice(scope.length)
  requests.set(path,(requests.get(path)||0)+1)
  const headers={'Cache-Control':'max-age=600',
    'Content-Type':path.endsWith('.json')?'application/json':'text/javascript'}
  return new Response(new Uint8Array(imports(path).bytes),{headers})
}
const stats=runInNewContext(source('source-worker.js')+'\n;()=>[current.modules.size,current.bytes,groupLimit]',
  {self,fetch,Headers,Response,setTimeout(){}})
const workers=[...source('src/auckland/workers.js').matchAll(/new URL\('\.\/([\w-]+-worker\.js)'/g)]
  .map(m=>'src/auckland/'+m[1])
const build='src/auckland/build-worker.js'
assert.ok(workers.includes(build))
const roots=['src/main.js',build,...workers]
let total=0,released=0,retained=0,entries=0
for(const [i,root] of roots.entries()){
  const files=new Set([root])
  for(const path of files){
    const {files:children,bytes}=imports(path)
    for(const child of children)files.add(child)
    const entering=i>0&&path===root
    const renderer=/^src\/(?:webgpu|wgsl)\//.test(path)
    if(renderer){
      assert.equal(i,0,'Worker now shares '+path)
      released+=bytes
    }else if(!entering&&!requests.has(path)){
      retained+=bytes
      entries++
    }
    const request={url:scope+path,method:'GET',headers:new Headers(),cache:'default',credentials:'same-origin',
      destination:path.endsWith('.json')?'json':i?'worker':'script',mode:entering?'same-origin':'cors'}
    let result
    events.fetch({request,clientId:entering?'0':String(i),resultingClientId:entering?String(i):'',
      respondWith(r){result=r}})
    const body=await (await result).arrayBuffer()
    assert.equal(body.byteLength,bytes,path)
    total++
  }
}
for(const path of graph.keys())assert.equal(requests.get(path),path===build?2:1,path)
const [count,bytes,limit]=stats()
assert.equal(count,entries)
assert.equal(bytes,retained)
assert.ok(released>0&&limit>=bytes)
console.log({total,distinct:graph.size,fetches:[...requests.values()].reduce((n,v)=>n+v,0),
  count,bytes,released,headroom:limit-bytes})
