// The walk and the building atlas can be the first page in a new tab.
// Protect the static import graph before the browser caches a failed import.
const root=new URL('../',import.meta.url)
const retryURL=new URL('source-worker.js',root)
async function connect(){
  // A Vite session started before a source update may still serve this
  // entry until it reloads its config. Leave hot modules to that server.
  if(import.meta.env?.DEV||document.querySelector('script[src$="/@vite/client"]'))return
  if(!isSecureContext||location.protocol==='file:')return
  const workers=navigator.serviceWorker
  if(!workers)return
  const active=workers.controller
  // Never replace a different application controlling the same page.
  if(active&&active.scriptURL!==retryURL.href)return
  const prior=await workers.getRegistration(root.href)
  if(prior&&[prior.active,prior.waiting,prior.installing].some(w=>w&&w.scriptURL!==retryURL.href))return
  await workers.register(retryURL,{scope:root.href})
  if(!workers.controller)await new Promise(done=>{
    const ready=()=>{workers.removeEventListener('controllerchange',ready);done()}
    workers.addEventListener('controllerchange',ready)
    if(workers.controller)ready()
  })
}

export async function prepareModules(){
  // Still start if storage is disabled, registration fails, or another
  // host serves the checked-in sources without a worker.
  let timer
  try{
    await Promise.race([connect(),new Promise(done=>{timer=setTimeout(done,2450)})])
  }catch{
    // Registration is optional. The document-level retry remains available.
  }finally{clearTimeout(timer)}
}
