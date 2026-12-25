// The browser remembers a failed native import for this document's lifetime.
// Retry a temporary failure before it reaches the module loader. Source
// files keep their original URLs and ordinary HTTP caching rules.
const root=self.registration.scope
const ceiling=24
const pending=[]
let running=0
const transient=new Set([408,425,429,500,502,503,504])
const delay=ms=>new Promise(done=>setTimeout(done,ms))

self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))

async function download(request,fresh){
  if(running>=ceiling)await new Promise(done=>pending.push(done))
  else running++
  try{
    return await fetch(request,fresh?{cache:'reload'}:undefined)
  }finally{
    if(pending.length)pending.shift()()
    else running--
  }
}

async function source(request,view){
  for(let i=0;;i++){
    let seconds=0
    try{
      const response=await download(request,i>0)
      // A broken transfer while reading a shared body gets the same
      // bounded retry as a failure before the response headers.
      if(response.status===200&&view&&view===current&&reusable(response))
        return await snapshot(view,response,request.url)
      if(!transient.has(response.status)||i===3||request.signal.aborted)return view?{response}:response
      const after=response.headers.get('Retry-After')
      seconds=Number(after)||(Date.parse(after)-Date.now())*.001||0
      if(seconds>5)return view?{response}:response
      response.body?.cancel().catch(()=>{})
    }catch(error){
      if(i===3||request.signal.aborted)throw error
    }
    await delay(Math.max(1000*seconds,235*2**i)+Math.random()*180)
  }
}

// The window and each worker have independent native module maps.
// Share public source only during one document's startup. A reload
// gets its own client ID, and a worker without an identified parent
// keeps the normal HTTP path. Never write code to persistent storage.
// The window and workers import just over 2,000 distinct sources
// (about 32 MiB decoded). Once a budget is full, let new requests
// proceed normally. Keep the existing snapshots for the later workers.
const lifetime=30,moduleLimit=2304,entryLimit=18*1024*1024,groupLimit=32*1024*1024
let current
function release(view){
  if(view!==current)return
  view.modules.clear()
  current=null
}
function viewer(event,path){
  const {clientId:id,resultingClientId:next,request:r}=event
  if(!id)return
  if(path==='src/main.js'&&r.destination==='script'){
    if(current)release(current)
    const view=current={ids:new Set([id]),modules:new Map(),bytes:0,until:Date.now()+1000*lifetime}
    setTimeout(()=>release(view),1000*lifetime)
  }
  const view=current
  if(!view||!view.ids.has(id))return
  if(Date.now()>=view.until)return release(view)
  if(next&&r.destination==='worker')view.ids.add(next)
  if(r.mode!=='cors'||r.credentials!=='same-origin'||r.cache!=='default'||r.integrity||
     !['script','worker','json'].includes(r.destination))return
  for(const name of ['Authorization','If-None-Match','If-Modified-Since','If-Match',
    'If-Unmodified-Since','Cache-Control','Pragma'])if(r.headers.has(name))return
  return view
}

function reusable(response){
  const headers=response.headers,rules=headers.get('Cache-Control')||''
  const stamp=Date.parse(headers.get('Date'))
  const age=Math.max(Number(headers.get('Age')||0),Number.isFinite(stamp)?(Date.now()-stamp)/1000:0)
  const max=Number(rules.match(/(?:^|,)\s*max-age\s*=\s*(\d+)\b/i)?.[1])
  if(response.redirected||!(max-age>=lifetime)||Number(headers.get('Content-Length'))>entryLimit||
     /(?:^|,)\s*(?:private|no-store|no-cache)\b/i.test(rules))return false
  return !headers.has('Vary')||/^accept-encoding$/i.test(headers.get('Vary'))
}
async function snapshot(view,response,url){
  const bytes=await response.arrayBuffer()
  const headers=new Headers(response.headers)
  // Fetch already decoded the HTTP transfer. Preserve the original MIME
  // type, including JSON modules, and let the browser set the length.
  headers.delete('Content-Encoding')
  headers.delete('Content-Length')
  if(bytes.byteLength>=entryLimit)release(view)
  // Keep body retries and concurrent sharing for the renderer. Only the
  // window imports those sources, so its own module map suffices once
  // the transfer completes. Leave the budget for later worker imports.
  const renderer=url.startsWith(root+'src/wgsl/')||url.startsWith(root+'src/webgpu/')
  if(renderer||view!==current||view.bytes+bytes.byteLength>groupLimit)return {bytes,headers,temporary:true}
  view.bytes+=bytes.byteLength
  return {bytes,headers}
}
async function shared(view,r){
  const prior=view.modules.get(r.url)
  if(!prior&&view.modules.size>=moduleLimit)return source(r)
  const pending=prior||source(r,view)
  if(!prior)view.modules.set(r.url,pending)
  let entry
  try{entry=await pending}
  catch(error){
    if(view.modules.get(r.url)===pending)view.modules.delete(r.url)
    if(prior&&error.name==='AbortError'&&!r.signal.aborted)return source(r)
    throw error
  }
  if(entry.response){
    // Non-shareable responses retain their original one-use stream.
    if(view.modules.get(r.url)===pending)view.modules.delete(r.url)
    return prior?source(r):entry.response
  }
  if(entry.temporary&&view.modules.get(r.url)===pending)view.modules.delete(r.url)
  return new Response(entry.bytes,{headers:entry.headers})
}

self.addEventListener('fetch',event=>{
  const r=event.request
  if(r.method!=='GET'||!r.url.startsWith(root)||r.mode==='navigate'||r.headers.has('Range'))return
  const path=r.url.slice(root.length).split('?')[0]
  if(!/^(?:src|vendor\/three)\/[\w./-]+\.(?:js|json)$/.test(path)&&
     !/^survey-data\/-?\d+_-?\d+\.bin$/.test(path))return
  const view=viewer(event,path)
  event.respondWith(view?shared(view,r):source(r))
})
