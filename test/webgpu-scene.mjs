// Exercise the renderer with its native WGSL modules, using an in-memory
// WebGPU device. A draw must never fetch a separate program library.
import assert from 'node:assert/strict'
const root=process.cwd(), quality=Number(process.argv[2]??1), output=process.argv[3]||'sdr'
const {backend}=await import(root+'/src/webgpu/backend.js')
const {rendererFor}=await import(root+'/src/render.js')

globalThis.self={cancelAnimationFrame(){}}
globalThis.window=globalThis
globalThis.matchMedia=()=>({matches:false})
globalThis.devicePixelRatio=1
globalThis.innerWidth=979
globalThis.innerHeight=468
globalThis.isSecureContext=true
globalThis.GPUTextureUsage={COPY_SRC:1,COPY_DST:2,TEXTURE_BINDING:4,STORAGE_BINDING:8,RENDER_ATTACHMENT:16}
globalThis.GPUShaderStage={VERTEX:1,FRAGMENT:2,COMPUTE:4}
globalThis.GPUBufferUsage={UNIFORM:0x40,COPY_DST:8}
globalThis.fetch=async url=>assert.fail('Unexpected program fetch '+url)

const contexts=[]
const surface={
  configure(config){this.config=config},getConfiguration(){return this.config},
  unconfigure(){this.config=null},getCurrentTexture:()=>({createView:()=>({})})
}
const canvas={width:780,height:440,style:{},setAttribute(){},addEventListener(){},removeEventListener(){},
  getContext(name){
    contexts.push(name)
    assert.equal(name,'webgpu')
    return surface
  }
}
let passes=0,records=0,submits=0,uploads=0,clears=0,computes=0,dispatches=0
function encoder(){
  let open=false
  return {
    beginComputePass(){
      assert.ok(!open)
      open=true
      computes++
      let pipeline
      return {
        setPipeline(p){pipeline=p},setBindGroup(i,b){assert.ok(b)},
        dispatchWorkgroups(x,y,z){assert.ok(open&&pipeline&&x*y*z>0);dispatches++},
        end(){assert.ok(open);open=false}
      }
    },
    beginRenderPass(d){
      assert.ok(!open)
      open=true
      passes++
      if(d.colorAttachments.some(a=>a?.loadOp==='clear'))clears++
      let pipeline
      return {
        setViewport(){},setScissorRect(){},setPipeline(p){pipeline=p},
        setBindGroup(i,b){assert.ok(b)},setVertexBuffer(i,b){assert.ok(b&&!b.dead)},
        setIndexBuffer(b){assert.ok(b&&!b.dead)},
        draw(){assert.ok(pipeline&&open);records++},
        drawIndexed(){assert.ok(pipeline&&open);records++},
        end(){assert.ok(open);open=false}
      }
    },
    finish(){assert.ok(!open);return {}}
  }
}
const device={
  async createRenderPipelineAsync(desc){
    return this.createRenderPipeline(desc)
  },
  lost:new Promise(()=>{}),addEventListener(){},destroy(){},
  features:new Set(['float32-filterable','float32-blendable']),
  limits:{maxVertexAttributes:16,maxTextureDimension2D:8192,maxBufferSize:1<<28},
  queue:{
    writeTexture(dst){assert.ok(dst.texture);uploads++},
    writeBuffer(dst){assert.ok(dst&&!dst.dead);uploads++},
    submit(list){assert.equal(list.length,1);submits++}
  },
  createCommandEncoder:encoder,
  createBindGroupLayout(desc){return desc},createBindGroup(desc){return desc},createPipelineLayout(desc){return desc},
  createShaderModule(desc){assert.ok(desc.code.length);return {...desc,getCompilationInfo:async()=>({messages:[]})}},
  createComputePipeline(desc){assert.ok(desc.layout&&desc.compute.module);return {...desc,getBindGroupLayout(){return {}}}},
  createRenderPipeline(desc){assert.ok(desc.layout&&desc.vertex.module&&desc.fragment.module);return {...desc,getBindGroupLayout(){return {}}}},
  createSampler(desc){return desc},
  createBuffer(descriptor){return {...descriptor,destroy(){this.dead=true}}},
  createTexture(desc){
    const [width,height,depthOrArrayLayers]=desc.size
    return {...desc,width,height,depthOrArrayLayers,createView(){assert.ok(!this.dead);return {}},destroy(){this.dead=true}}
  }
}
Object.defineProperty(navigator,'gpu',{value:{
  requestAdapter:async()=>({features:device.features,requestDevice:async()=>device}),
  getPreferredCanvasFormat:()=>'bgra8unorm'
}})
const opts=new URLSearchParams('gpuDebug&display='+output)
globalThis.isSecureContext=false
await assert.rejects(backend(canvas,opts,quality),e=>e.unavailable===true)
assert.throws(()=>rendererFor(canvas,quality,null),/WebGPU/)
assert.deepEqual(contexts,[])
globalThis.isSecureContext=true
const api=await backend(canvas,opts,quality)
assert.equal(api.hdr,quality>0&&output==='hdr')
const view=rendererFor(canvas,quality,api)
assert.equal(api.context,view.renderer.getContext())
const gl=api.context
assert.equal(view.renderer.capabilities.maxTextures,gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS))
assert.equal(gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),16)
assert.equal(gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS),16)
assert.equal(api.context.drawingBufferWidth,979)
assert.equal(api.context.drawingBufferHeight,468)
assert.deepEqual(contexts,['webgpu'])
view.region={shadowBase:0}
const T=await import(root+'/vendor/three/three.module.js')
const {District}=await import(root+'/src/auckland/batch.js')
const {meshFrom}=await import(root+'/src/auckland/materials.js')
const district=new District({terrain:()=>0},0,0,60,0,quality)
district.box(0,0,-6,1,1,1,0xffae31,'fluoro')
const mat={fluoro:new T.MeshBasicMaterial({color:new T.Color(4.7,4.37,3.8)})}
const feature=meshFrom(district.finish().parts[0],mat)
view.scene.add(feature)
const finish=new T.MeshLambertMaterial({vertexColors:true})
finish.customProgramCacheKey=()=> 'Auckland daylight'
view.scene.add(new T.Mesh(feature.geometry,finish))
view.prime({})
await view.compiling
assert.equal(api.stats.warm.started,1)
assert.equal(api.stats.warm.failed,0)
view.draw(0,1/60)
view.draw(1,1/60)
assert.deepEqual(contexts,['webgpu'])
console.log({quality,output,contexts,passes,records,computes,dispatches,submits,uploads,clears,stats:api.stats})
assert.ok(api.stats.frames>=2)
assert.equal(api.stats.warm.used,1)
for(const {program} of view.renderer.info.programs){
  for(const stage of program.stages??[]){
    assert.ok(stage.textures.length<=16)
    assert.ok(stage.textures.filter(t=>t.sampler!=null).length<=16)
  }
}
finish.dispose()
assert.deepEqual(api.stats.errors,[])
assert.deepEqual(api.stats.unknown,[])
assert.equal(api.stats.missed,0)
feature.geometry.dispose();mat.fluoro.dispose()
view.renderer.dispose()
api.disable()
