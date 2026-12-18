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

async function source(request){
  for(let i=0;;i++){
    let seconds=0
    try{
      const response=await download(request,i>0)
      if(!transient.has(response.status)||i===3||request.signal.aborted)return response
      const after=response.headers.get('Retry-After')
      seconds=Number(after)||(Date.parse(after)-Date.now())*.001||0
      if(seconds>5)return response
      response.body?.cancel().catch(()=>{})
    }catch(error){
      if(i===3||request.signal.aborted)throw error
    }
    await delay(Math.max(1000*seconds,235*2**i)+Math.random()*180)
  }
}

self.addEventListener('fetch',event=>{
  const r=event.request
  if(r.method!=='GET'||!r.url.startsWith(root)||r.mode==='navigate'||r.headers.has('Range'))return
  const path=r.url.slice(root.length).split('?')[0]
  if(!/^(?:src|vendor\/three)\/[\w./-]+\.(?:js|json)$/.test(path))return
  event.respondWith(source(r))
})
