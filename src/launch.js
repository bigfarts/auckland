// Vite and the portable viewer start main.js directly.
async function launch(){
  await import('./source-connection.js').then(m=>m.prepareModules()).catch(()=>{})
  let release,discard,failed=false
  try{
    const [{reserveDevice},{hosted,prepareSurvey}]=await Promise.all([
      import('./webgpu/device.js'),import('./auckland/published.js')
    ])
    const onPages=hosted()
    const opts=new URLSearchParams(location.search)
    if(onPages){
      release=await reserveDevice()
      const packets=import('./auckland/packet-reader.js').catch(()=>null)
      prepareSurvey(opts,packets)
    }
    const entry=import('./main.js')
    // The material reader has a small, independent graph. Start decoding
    // while the native street modules arrive. Both imports use the same URL
    // and module map, even when the full entry finishes first.
    if(onPages&&!navigator.connection?.saveData){
      import('./materials.js').then(m=>{
        if(!failed)discard=m.prepareMaterials(opts)
      }).catch(()=>{}) // A failed static dependency is reported by entry.
      // Let one of the two street graphs overlap the main import. Waiting
      // for workers.js keeps the entry ahead in the shared source queue.
      // A failure or a navigation can arrive even before this import.
      const opening=new AbortController()
      const stop=()=>opening.abort()
      window.addEventListener('walk-load-failure',stop,{signal:opening.signal})
      window.addEventListener('pagehide',stop,{signal:opening.signal})
      import('./auckland/workers.js').then(m=>m.prepareMesher(opening)).catch(stop)
    }
    await entry
  }catch(error){
    failed=true
    discard?.()
    const message=error.unavailable?error.message:'The viewer could not finish loading. Check your connection.'
    window.dispatchEvent(new CustomEvent('walk-load-failure',{detail:{message,retry:!error.unavailable}}))
  }finally{release?.()}
}
launch()
