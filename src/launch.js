// Only the native source viewer needs a network retry for module imports.
// Vite and the portable viewer start main.js directly.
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
  if(!workers.controller)await new Promise(done=>workers.addEventListener('controllerchange',done,{once:true}))
}

async function launch(){
  // Still start if storage is disabled, registration fails, or another
  // host serves the checked-in sources without a worker.
  let timer
  try{
    await Promise.race([connect(),new Promise(done=>{timer=setTimeout(done,2450)})])
  }catch{
    // Registration is optional. The document-level retry remains available.
  }finally{clearTimeout(timer)}
  let release
  try{
    const [{reserveDevice},{hosted,prepareSurvey}]=await Promise.all([
      import('./webgpu/device.js'),import('./auckland/published.js')
    ])
    if(hosted()){
      release=await reserveDevice()
      const packets=import('./auckland/packet-reader.js').catch(()=>null)
      prepareSurvey(new URLSearchParams(location.search),packets)
    }
    await import('./main.js')
  }catch(error){
    const message=error.unavailable?error.message:'The viewer could not finish loading. Check your connection.'
    window.dispatchEvent(new CustomEvent('walk-load-failure',{detail:{message,retry:!error.unavailable}}))
  }finally{release?.()}
}
launch()
