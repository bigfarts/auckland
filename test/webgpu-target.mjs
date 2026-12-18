import {readPixels} from '../src/webgpu/read-pixels.js'

export async function onDevice(run){
  const adapter=await navigator.gpu.requestAdapter()
  if(!adapter)throw Error('No WebGPU adapter for shader test')
  const device=await adapter.requestDevice()
  try{
    device.pushErrorScope('validation')
    const result=await run(device)
    const error=await device.popErrorScope()
    if(error)throw Error(error.message)
    return result
  }finally{device.destroy()}
}

// The generated layouts track each probe's real resources. For example,
// the six-sample contact path has no colour lookup or frame binding.
export function target(device,source,width,height,inputs){
  const {block,textures}=source
  const format='rgba8unorm'
  const texture=device.createTexture({size:[width,height],format,
    usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})
  const colour={texture,width,height,format,mipLevelCount:1,layers:1}
  const view=texture.createView()
  const visibility=GPUShaderStage.FRAGMENT
  const entries=[],resources=[]
  for(const {name,binding,sampler,depth} of textures){
    const t=inputs[name]
    const viewDimension=t.depthOrArrayLayers>1?'2d-array':'2d'
    const sampleType=depth?'depth':t.format==='r32float'?'unfilterable-float':'float'
    const type=depth?'comparison':name==='spectrum'?'filtering':'non-filtering'
    const options=depth?{compare:'less-equal'}:name==='spectrum'?
      {addressModeU:'repeat',addressModeV:'repeat',minFilter:'linear',magFilter:'linear',mipmapFilter:'linear'}:{}
    entries.push({binding,visibility,texture:{sampleType,viewDimension}},
      {binding:sampler,visibility,sampler:{type}})
    resources.push({binding,resource:t.createView({dimension:viewDimension})},
      {binding:sampler,resource:device.createSampler(options)})
  }
  const parameters=device.createBuffer({size:block.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
  const bindGroupLayouts=[
    device.createBindGroupLayout({entries:[{binding:block.binding,visibility,buffer:{type:'uniform'}}]}),
    device.createBindGroupLayout({entries})
  ]
  const pipeline=device.createRenderPipeline({
    layout:device.createPipelineLayout({bindGroupLayouts}),
    vertex:{module:device.createShaderModule({code:source.vertex}),entryPoint:'main'},
    fragment:{module:device.createShaderModule({code:source.fragment}),entryPoint:'main',targets:[{format}]}
  })
  const uniforms=device.createBindGroup({layout:bindGroupLayouts[0],entries:[{binding:block.binding,resource:{buffer:parameters}}]})
  const images=device.createBindGroup({layout:bindGroupLayouts[1],entries:resources})
  return async values=>{
    const bytes=new ArrayBuffer(block.byteLength)
    for(const {name,type,offset} of block.fields){
      if(!(name in values))throw Error('Missing probe parameter '+name)
      const input=values[name]
      if(type==='bool')new DataView(bytes).setUint32(offset,Number(input),true)
      else new Float32Array(bytes,offset).set(Array.isArray(input)?input:[input])
    }
    device.queue.writeBuffer(parameters,0,bytes)
    const encoder=device.createCommandEncoder()
    const pass=encoder.beginRenderPass({colorAttachments:[{view,loadOp:'clear',storeOp:'store'}]})
    pass.setPipeline(pipeline)
    pass.setBindGroup(0,uniforms)
    pass.setBindGroup(1,images)
    pass.draw(3)
    pass.end()
    return readPixels(device,{get:()=>colour},()=>device.queue.submit([encoder.finish()]),
      null,0,0,width,height,new Uint8Array(width*height*4))
  }
}
