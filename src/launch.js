// Vite and the portable viewer start main.js directly.
async function launch(){
  await import('./source-connection.js').then(m=>m.prepareModules()).catch(()=>{})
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
