// Run the real WGSL selector and district vertex packing on a fake device.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.core.js'
import {context} from '../src/webgpu/context.js'
import {programs} from '../src/webgpu/programs.js'
import {buffers} from '../src/webgpu/gpu-buffers.js'

globalThis.GPUShaderStage={VERTEX:1,FRAGMENT:2}
globalThis.GPUBufferUsage={UNIFORM:64,COPY_DST:8}

function setup(create){
  const stats={modules:0,pipelines:0},calls=[]
  const device={
    limits:{},features:new Set(),lost:new Promise(()=>{}),
    createBuffer(){return {destroy(){}}},createBindGroup:q=>q,
    createBindGroupLayout:q=>q,createPipelineLayout:q=>q,
    createShaderModule(q){return {...q,getCompilationInfo:async()=>({messages:[]})}},
    createRenderPipelineAsync:create,
    createRenderPipeline(d){calls.push(d);return {index:calls.length,d}}
  }
  const gl=context({},device)
  const api=programs(gl,device,null,e=>assert.fail(String(e)),stats)
  const input=buffers(gl,device,()=>{},e=>assert.fail(String(e)))
  const requested={shaderID:'lambert',customProgramCacheKey:'Auckland daylight',
    opaque:true,envMapSize:256,vertexColors:true,vertexNormals:true}
  function make(flags={}){
    const handle=api.hooks.createWGSLProgram({...requested,...flags})
    api.hooks.useProgram(handle)
    return api.ready()
  }
  const p=make()
  const m=new T.MeshLambertMaterial({vertexColors:true})
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3))
  g.setAttribute('normal',new T.BufferAttribute(new Int8Array(9),3,true))
  g.setAttribute('color',new T.Float16BufferAttribute(9,3))
  const mesh=new T.Mesh(g,m)
  const root=new T.Group()
  root.add(mesh,mesh.clone())
  const properties=new Map([[m,{programs:new Set([{program:p.handle}])}]])
  const prime=()=>api.prewarm(root,{properties},input.preview,'rgba16float')
  const descriptor=()=>({
    primitive:{topology:'triangle-list',frontFace:'cw',cullMode:'back'},
    vertex:{buffers:input.preview(mesh,p.attributes)},
    fragment:{targets:[{format:'rgba16float',writeMask:15}]},
    depthStencil:{format:'depth24plus',depthCompare:'less-equal',depthWriteEnabled:true}
  })
  return {api,p,m,make,prime,stats,calls,descriptor}
}

{
  const {api,p,make,prime,stats,calls,descriptor}=setup(async d=>({d}))
  const q=make()
  assert.notEqual(p.uniforms,q.uniforms)
  assert.notEqual(p.blocks[0].bytes,q.blocks[0].bytes)
  assert.notEqual(p.textures,q.textures)
  await prime()
  assert.equal(stats.warm.started,1)
  assert.equal(stats.warm.failed,0)
  assert.equal(stats.pipelines,1)
  const d=descriptor()
  assert.deepEqual(d.vertex.buffers.map(b=>b.attributes.map(q=>q.format)),[['float32x3'],['snorm8x4','float16x4']])
  const hit=api.pipeline(p,d,'u16')
  assert.equal(stats.warm.used,1)
  assert.equal(api.pipeline(q,descriptor(),'u32'),hit)
  assert.equal(calls.length,0)
  api.release()
  assert.equal(api.pipeline(q,descriptor(),'again'),hit)
  for(const [i,change] of [
    a=>a.primitive.frontFace='ccw',a=>a.primitive.cullMode='none',
    a=>a.depthStencil.depthWriteEnabled=false,a=>a.depthStencil.depthBias=-1,
    a=>a.fragment.targets[0].format='rgba8unorm',a=>a.fragment.targets[0].writeMask=0,
    a=>a.vertex.buffers[0].arrayStride=16
  ].entries()){
    const other=descriptor()
    change(other)
    assert.notEqual(api.pipeline(q,other,'state'+i),hit)
  }
  const another=make({customProgramCacheKey:'Auckland daylight timber lamp curvature'})
  assert.notEqual(api.pipeline(another,d,'u16'),hit)
  api.hooks.deleteProgram(p.handle)
  assert.equal(api.pipeline(q,descriptor(),'retained'),hit)
  api.hooks.deleteProgram(q.handle)
  assert.notEqual(api.pipeline(make(),descriptor(),'new'),hit)
  api.dispose()
}

// The active render can encounter a variant before the async driver
// finishes. Never overwrite that real synchronous pipeline on completion.
{
  const pending=Promise.withResolvers()
  const {api,p,prime,stats,descriptor}=setup(()=>pending.promise)
  const finish=prime()
  const first=api.pipeline(p,descriptor(),'early')
  pending.resolve({late:true})
  await finish
  assert.equal(api.pipeline(p,descriptor(),'second'),first)
  assert.equal(stats.pipelines,1)
  assert.equal(stats.warm.used,0)
  api.dispose()
}

// Loss or shutdown must unblock startup, including on a stalled driver.
for(const reject of [true,false]){
  const deferred=Promise.withResolvers()
  const {api,prime,stats}=setup(()=>deferred.promise)
  const finish=prime()
  api.dispose()
  await finish
  if(reject)deferred.reject(Error('lost'))
  else deferred.resolve({late:true})
  await new Promise(done=>setImmediate(done))
  assert.equal(stats.pipelines,0)
  assert.equal(stats.warm.failed,0)
}

{
  const {api,p,prime,stats,descriptor,calls}=setup(async()=>{throw Error('compile failed')})
  await prime()
  assert.equal(stats.warm.failed,1)
  api.pipeline(p,descriptor(),'draw')
  assert.equal(calls.length,1)
  api.dispose()
}

{
  const {api,p,prime,descriptor,calls}=setup(async()=>({unused:true}))
  await prime()
  api.release()
  api.pipeline(p,descriptor(),'draw')
  assert.equal(calls.length,1)
  api.dispose()
}

{
  const {api,p,prime,stats,descriptor,calls}=setup(()=>new Promise(()=>{}))
  const previous=globalThis.setTimeout
  try{
    globalThis.setTimeout=fn=>previous(fn,0)
    await prime()
  }finally{globalThis.setTimeout=previous}
  assert(stats.warm.timeout)
  api.pipeline(p,descriptor(),'draw')
  assert.equal(calls.length,1)
  api.dispose()
}
console.log('WebGPU exact pipeline reuse, shutdown, late completion, failure and timeout passed')
