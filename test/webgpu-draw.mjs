// Replay real draw hooks against a strict, per-pass WebGPU command recorder.
import assert from 'node:assert/strict'
import {backend} from '../src/webgpu/backend.js'

globalThis.GPUShaderStage={VERTEX:1,FRAGMENT:2}
globalThis.GPUTextureUsage={COPY_SRC:1,COPY_DST:2,TEXTURE_BINDING:4,STORAGE_BINDING:8,RENDER_ATTACHMENT:16}
globalThis.GPUBufferUsage={UNIFORM:64,COPY_DST:8}
globalThis.isSecureContext=true
const events=[],log=[]
const pass=()=>{
  let viewport,crop,pipeline,sample,offsets
  return {
    setViewport(...rect){viewport=rect;events.push('viewport')},
    setScissorRect(...rect){crop=rect;events.push('crop')},
    setPipeline(p){pipeline=p;events.push('pipeline')},
    setBindGroup(i,group,values){
      if(i===0){offsets=[...values];events.push('uniforms')}
      else{sample=group;events.push('sample')}
    },
    setVertexBuffer(){},
    draw(){
      assert.ok(viewport&&crop&&pipeline&&sample&&offsets)
      log.push({viewport,crop,pipeline,sample,offsets})
      offsets=null
    },
    end(){}
  }
}
const device={
  lost:new Promise(()=>{}),addEventListener(){},destroy(){},
  limits:{},features:new Set(),
  createBuffer:q=>({...q,destroy(){}}),createSampler:q=>q,
  createBindGroup:q=>q,createBindGroupLayout:q=>q,createPipelineLayout:q=>q,
  createTexture:q=>({...q,createView:()=>({}),destroy(){}}),
  createShaderModule:q=>({...q,getCompilationInfo:async()=>({messages:[]})}),
  createRenderPipeline:q=>q,
  createCommandEncoder:()=>({beginRenderPass:pass,finish:()=>({})}),
  queue:{writeBuffer(){},submit(){}}
}
Object.defineProperty(navigator,'gpu',{value:{
  requestAdapter:async()=>({features:device.features,requestDevice:async()=>device}),
  getPreferredCanvasFormat:()=>'bgra8unorm'
}})
const canvas={width:640,height:480,getContext:()=>({configure(){},unconfigure(){}})}
const api=await backend(canvas,new URLSearchParams('debug&gpuDebug'),0)
const gl=api.context
const program=gl.createWGSLProgram({shaderID:'lambert',customProgramCacheKey:'Auckland daylight',
  opaque:true,envMapSize:256,vertexColors:true,vertexNormals:true})
gl.useProgram(program)
const draw=()=>gl.drawArrays(gl.TRIANGLES,0,3)
const clear=()=>gl.clear(gl.COLOR_BUFFER_BIT)
const count=name=>events.filter(k=>k===name).length
gl.viewport(0,0,640,480)
clear()
draw()
gl.uniformMatrix4fv(gl.getUniformLocation(program,'modelMatrix'),false,new Float32Array(16))
draw()
assert.equal(log.length,2)
assert.equal(count('pipeline'),1)
assert.equal(count('sample'),1)
assert.equal(count('viewport'),1)
assert.equal(count('crop'),1)
assert.notDeepEqual(log[0].offsets,log[1].offsets)
gl.viewport(12,20,0,200)
draw();draw()
assert.equal(log.length,2)
gl.viewport(7,5,630,470)
gl.scissor(31,27,90,40)
gl.enable(gl.SCISSOR_TEST)
draw()
assert.deepEqual(log.at(-1).viewport,[7,5,630,470,0,1])
assert.deepEqual(log.at(-1).crop,[31,27,90,40])
gl.disable(gl.SCISSOR_TEST)
draw()
assert.deepEqual(log.at(-1).crop,[0,0,640,480])
assert.equal(count('pipeline'),1)
const before=log.at(-1)
gl.bindTexture(gl.TEXTURE_CUBE_MAP,gl.createTexture())
gl.texStorage2D(gl.TEXTURE_CUBE_MAP,1,gl.RGBA8,4,4)
draw()
assert.equal(log.at(-1).pipeline,before.pipeline)
assert.notEqual(log.at(-1).sample,before.sample)
gl.enable(gl.CULL_FACE)
draw();draw()
assert.notEqual(log.at(-1).pipeline,before.pipeline)
assert.equal(count('pipeline'),2)
assert.equal(count('sample'),3)
clear()
draw()
assert.equal(count('pipeline'),3)
assert.equal(count('sample'),4)
assert.equal(count('uniforms'),log.length)
assert.deepEqual(api.stats.errors,[])
assert.equal(api.stats.draws,8)
api.disable()
console.log('Pass-local viewport, scissor, pipeline and texture replay passed')
