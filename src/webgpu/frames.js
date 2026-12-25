// Preserve the GL origin in every intermediate pass. The generated vertex
// shaders negate clip y so a sample at row zero remains at row zero. Only
// presentation changes from that convention to the display orientation.
const presentShader=`
@group(0) @binding(0) var film:texture_2d<f32>;
@vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 let corner=vec2f(f32((i<<1)&2u),f32(i&2u));
 return vec4f(corner*2.-1.,0.,1.);
}
@fragment fn present(@builtin(position) q:vec4f)->@location(0) vec4f{
 let px=vec2i(i32(q.x),i32(textureDimensions(film).y)-1-i32(q.y));
 return vec4f(textureLoad(film,px,0).rgb,1.);
}
`

function output(device,layer,hdr){
  const surface=layer.getContext('webgpu')
  const format=hdr?'rgba16float':navigator.gpu.getPreferredCanvasFormat()
  const config={device,format,colorSpace:'srgb',alphaMode:'opaque'}
  if(hdr)config.toneMapping={mode:'extended'}
  if(!surface)throw Object.assign(Error('WebGPU unavailable'),{unavailable:true})
  surface.configure(config)
  if(hdr&&surface.getConfiguration?.().toneMapping?.mode!=='extended')return output(device,layer,false)
  const module=device.createShaderModule({code:presentShader})
  const pipeline=device.createRenderPipeline({
    label:'Auckland film',layout:'auto',vertex:{module,entryPoint:'screen'},
    fragment:{module,entryPoint:'present',targets:[{format}]}
  })
  let group,old
  return {hdr,
    draw(encoder,view){
      if(view!==old){
        group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:view}]})
        old=view
      }
      const pass=encoder.beginRenderPass({colorAttachments:[{
        view:surface.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store'
      }]})
      pass.setPipeline(pipeline)
      pass.setBindGroup(0,group)
      pass.draw(3)
      pass.end()
    },
    close(){surface.unconfigure()}
  }
}

export function frames(gl,device,layer,textures,submit,stop,fail,hdr=false){
  let outputLayer=output(device,layer,hdr)
  hdr=outputLayer.hdr
  const fb=new WeakMap(),rb=new WeakMap()
  let draw=null,depth=null,screen=null
  let sky=[0,0,0,0],distance=1
  const bounds=[0,0,1,1],crop=[0,0,1,1]
  let viewport=0
  const base={label:'viewer'}
  const hooks={
    bindFramebuffer(target,id){
      if(target===gl.READ_FRAMEBUFFER||draw===id)return
      stop(); draw=id
      if(id&&!fb.has(id))fb.set(id,{})
    },
    bindRenderbuffer(target,handle){depth=handle},
    framebufferTexture2D(target,attachment,type,handle,mip){
      if(!draw||target===gl.READ_FRAMEBUFFER)return
      stop()
      const record=fb.get(draw)
      const name=attachment===gl.COLOR_ATTACHMENT0?'rgb':'z'
      record[name]=handle?{handle,mip,layer:type===gl.TEXTURE_2D?0:type-gl.TEXTURE_CUBE_MAP_POSITIVE_X}:null
    },
    renderbufferStorage(target,format,width,height){
      if(!depth)return
      if(rb.has(depth))hooks.deleteRenderbuffer(depth)
      const spec={format:format===gl.DEPTH_COMPONENT16?'depth16unorm':'depth24plus',width,height}
      spec.texture=device.createTexture({size:[width,height,1],format:spec.format,usage:GPUTextureUsage.RENDER_ATTACHMENT})
      rb.set(depth,spec)
    },
    deleteRenderbuffer(id){
      const part=rb.get(id)
      if(!part)return
      submit()
      part.texture.destroy()
      rb.delete(id)
    },
    framebufferRenderbuffer(target,attachment,type,handle){
      if(!draw||target===gl.READ_FRAMEBUFFER)return
      stop()
      fb.get(draw).z=handle?{buffer:handle}:null
    },
    deleteFramebuffer(id){if(draw===id){stop();draw=null}fb.delete(id)},
    viewport(x,y,w,h){viewport++;bounds[0]=x;bounds[1]=y;bounds[2]=w;bounds[3]=h},
    scissor(x,y,w,h){viewport++;crop[0]=x;crop[1]=y;crop[2]=w;crop[3]=h},
    clearColor(r,g,b,a){sky=[r,g,b,a]},
    clearDepth(value){distance=value}
  }
  function display(){
    const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight
    if(!screen||screen.width!==width||screen.height!==height){
      if(screen){submit();screen.texture.destroy();screen.z.destroy()}
      const size=[width,height,1]
      const format=hdr?'rgba16float':'rgba8unorm'
      const texture=device.createTexture({size,format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC})
      const z=device.createTexture({size,format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT})
      screen={texture,z,width,height,format,layers:1,mipLevelCount:1}
      base.rgb={view:texture.createView(),format,width,height}
      base.z={view:z.createView(),format:'depth24plus',width,height}
    }
    return base
  }
  function resolve(q){
    if(!q||(!q.handle&&!q.buffer))return q
    const spec=q.buffer?rb.get(q.buffer):textures.get(q.handle)
    if(!spec?.texture)throw Error('Unallocated WebGPU attachment')
    if(q.texture!==spec.texture){
      const level=q.mip||0
      q.texture=spec.texture
      q.width=Math.max(1,spec.width>>level);q.height=Math.max(1,spec.height>>level)
      q.format=spec.format
      q.view=spec.texture.createView({dimension:'2d',baseMipLevel:level,mipLevelCount:1,
        baseArrayLayer:q.layer||0,arrayLayerCount:1})
    }
    return q
  }
  function start(record,mask){
    const target=draw?fb.get(draw):display()
    const c=resolve(target.rgb),d=resolve(target.z)
    if(!c&&!d)throw Error('WebGPU render pass has no target')
    if(c?.handle)textures.mark(c.handle)
    if(d?.handle)textures.mark(d.handle)
    const descriptor={
      colorAttachments:c?[{view:c.view,loadOp:mask&gl.COLOR_BUFFER_BIT?'clear':'load',clearValue:sky,storeOp:'store'}]:[],
      depthStencilAttachment:d?{view:d.view,depthLoadOp:mask&gl.DEPTH_BUFFER_BIT?'clear':'load',
        depthClearValue:distance,depthStoreOp:'store'}:undefined
    }
    const pass=record().beginRenderPass(descriptor)
    const {width,height}=c||d
    return {pass,width,height,format:c?.format,depth:d?.format}
  }
  function extent(frame,cropped){
    // Viewport and scissor belong to this render pass. A zero-sized
    // viewport must keep rejecting draws until the bounds change.
    if(frame.viewport===viewport&&frame.cropped===cropped)return true
    let [x,y,w,h]=bounds
    const {pass,width,height}=frame
    x=Math.max(0,x);y=Math.max(0,y)
    w=Math.min(width-x,w);h=Math.min(height-y,h)
    if(w<=0||h<=0)return false
    pass.setViewport(x,y,w,h,0,1)
    if(!cropped)pass.setScissorRect(0,0,width,height)
    else{
      const l=Math.max(0,crop[0]),a=Math.max(0,crop[1])
      pass.setScissorRect(l,a,Math.max(0,Math.min(width,crop[0]+crop[2])-l),Math.max(0,Math.min(height,crop[1]+crop[3])-a))
    }
    frame.viewport=viewport
    frame.cropped=cropped
    return true
  }
  function release(){
    if(!screen)return
    screen.texture.destroy()
    screen.z.destroy()
    screen=null
    base.rgb=base.z=null
  }
  function setHDR(value){
    if(!!value===hdr)return hdr
    submit()
    release()
    outputLayer.close()
    outputLayer=output(device,layer,!!value)
    hdr=outputLayer.hdr
    return hdr
  }
  return {hooks,start,extent,setHDR,get hdr(){return hdr},screen:()=>screen,present(encoder){
    if(screen)outputLayer.draw(encoder,base.rgb.view)
  },dispose(){
    release()
    outputLayer.close()
  }}
}
