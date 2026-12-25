// Native launch can qualify the browser before the large source graph.
// The renderer consumes that very device. Vite and file launches acquire
// one directly here, with the same options and no preliminary probe.
let reserved
export async function takeDevice(){
  if(reserved){
    const device=reserved
    reserved=null
    return device
  }
  const request=async()=>{
    if(!navigator.gpu||!globalThis.isSecureContext)return null
    const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'})
    if(!adapter)return null
    const options=['float32-filterable','float32-blendable','texture-compression-bc','texture-compression-etc2','texture-compression-astc']
    return adapter.requestDevice({label:'Auckland city',requiredFeatures:options.filter(name=>adapter.features.has(name))})
  }
  let device
  try{device=await request()}catch(e){console.warn('WebGPU device unavailable',e)}
  if(!device){
    const message=globalThis.isSecureContext
      ?'This walk needs WebGPU. Open it in a WebGPU-enabled browser with hardware acceleration turned on.'
      :'WebGPU requires HTTPS or localhost. Open the secure version of the walk.'
    throw Object.assign(Error(message),{unavailable:true})
  }
  return device
}

export async function reserveDevice(){
  reserved=await takeDevice()
  return ()=>{
    reserved?.destroy()
    reserved=null
  }
}
