// Render in WebGL as usual. An opaque extended-range WebGPU surface can
// present the final half-float sRGB values, including values above 1, on
// supported displays. Never read the full-size image back into JavaScript.
const format='rgba16float'
function configuration(device,read=false){
  const use=GPUTextureUsage
  return {device,format,colorSpace:'srgb',alphaMode:'opaque',toneMapping:{mode:'extended'},
    usage:use.RENDER_ATTACHMENT|use.COPY_DST|(read?use.COPY_SRC:0)}
}
function forward(device,canvas,output){
  const texture=output.getCurrentTexture()
  device.queue.copyExternalImageToTexture({source:canvas},
    {texture,colorSpace:'srgb',premultipliedAlpha:true},[canvas.width,canvas.height])
  return texture
}

// A browser can accept the extended configuration and still clamp the
// source during an interop copy. Verify the actual path with two pixels.
async function verify(device){
  const make=()=>Object.assign(document.createElement('canvas'),{width:2,height:1})
  const input=make(),gl=input.getContext('webgl2',{alpha:true,antialias:false})
  const out=make().getContext('webgpu')
  if(!gl||!gl.drawingBufferStorage||!gl.getExtension('EXT_color_buffer_float')||!out?.getConfiguration)return false
  const buffer=device.createBuffer({size:256,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
  try{
    out.configure(configuration(device,true))
    if(out.getConfiguration().toneMapping?.mode!=='extended')return false
    gl.drawingBufferStorage(gl.RGBA16F,2,1)
    if(gl.drawingBufferFormat!==gl.RGBA16F)return false
    gl.clearColor(.5,1.5,2,1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    const texture=forward(device,input,out)
    const command=device.createCommandEncoder()
    command.copyTextureToBuffer({texture},{buffer,bytesPerRow:256},[2,1])
    device.queue.submit([command.finish()])
    await buffer.mapAsync(GPUMapMode.READ)
    // Half floats for 0.5, 1.5 and 2.0, allowing minor conversion roundoff.
    const sample=new Uint16Array(buffer.getMappedRange(),0,4)
    return [0x3800,0x3e00,0x4000].every((n,i)=>Math.abs(sample[i]-n)<=3)
  }finally{
    buffer.destroy()
    out.unconfigure()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

export function displayOutput(view,quality,refresh){
  const {renderer,info,uniforms}=view
  const gl=renderer.getContext(),canvas=renderer.domElement
  const mode=new URLSearchParams(location.search).get('display')
  const media=matchMedia('(dynamic-range: high)')
  info.displayHDR=false
  if(!quality||mode==='sdr'||!info.hdr||!gl.drawingBufferStorage||
     !gl.getContextAttributes()?.alpha||!navigator.gpu)return
  const checkbox=document.getElementById('displayHDR')
  const layer=document.createElement('canvas')
  layer.id='extended'
  layer.setAttribute('aria-hidden','true')
  layer.hidden=true
  let output,device,opening=false,failed=false,requested=true

  function resize(){
    if(!info.displayHDR)return
    const w=canvas.width,h=canvas.height
    if(layer.width!==w)layer.width=w
    if(layer.height!==h)layer.height=h
    if(gl.drawingBufferFormat!==gl.RGBA16F)gl.drawingBufferStorage(gl.RGBA16F,w,h)
    if(gl.drawingBufferFormat!==gl.RGBA16F)disable()
  }
  function set(enabled){
    if(info.displayHDR===enabled)return
    info.displayHDR=uniforms.extended.value=enabled
    if(enabled)resize()
    else{
      layer.hidden=true
      if(gl.drawingBufferFormat===gl.RGBA16F)
        gl.drawingBufferStorage(gl.RGBA8,canvas.width,canvas.height)
      layer.width=layer.height=1
    }
    view.invalidate()
    refresh()
  }
  function disable(){
    if(failed)return
    failed=true
    set(false)
    checkbox.parentElement.hidden=true
    output?.unconfigure()
    layer.remove()
    device?.destroy()
  }
  function present(){
    if(!info.displayHDR)return
    try{
      forward(device,canvas,output)
      layer.hidden=false
    }catch{disable()}
  }
  const compatible=()=>mode==='hdr'||media.matches
  async function update(){
    if(failed||opening)return
    if(!compatible()){
      checkbox.parentElement.hidden=true
      set(false)
      return
    }
    if(!device){
      opening=true
      try{
        const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'})
        if(!adapter)return disable()
        device=await adapter.requestDevice()
        device.lost.then(disable)
        device.addEventListener('uncapturederror',disable)
        if(!await verify(device)||failed)return disable()
        output=layer.getContext('webgpu')
        output.configure(configuration(device))
        canvas.after(layer)
        view.presentation={resize,present}
      }catch{return disable()}
      finally{opening=false}
    }
    if(!compatible())return
    checkbox.parentElement.hidden=false
    checkbox.checked=requested
    set(requested)
  }
  checkbox.onchange=()=>{requested=checkbox.checked;update()}
  media.addEventListener('change',update)
  update()
}
