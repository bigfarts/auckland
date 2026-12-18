import assert from 'node:assert/strict'
import {context} from '../src/webgpu/context.js'

let requested=0, lose
const canvas={width:1160,height:650,getContext(name){requested++;throw Error('Unexpected context '+name)}}
const device={
  lost:new Promise(resolve=>lose=resolve),
  features:new Set(['float32-filterable','texture-compression-bc']),
  limits:{
    maxVertexAttributes:23,maxTextureDimension2D:12288,maxTextureDimension3D:1024,
    maxSampledTexturesPerShaderStage:16,maxSamplersPerShaderStage:12,
    maxInterStageShaderVariables:17,maxUniformBufferBindingSize:32768
  }
}
const gl=context(canvas,device)
assert.equal(Object.getPrototypeOf(gl),Object.prototype)
assert.equal(gl.canvas,canvas)
assert.equal(gl.TRIANGLES,4)
assert.equal(gl.ARRAY_BUFFER,34962)
assert.equal(gl.FLOAT_MAT4,35676)
assert.equal(gl.SAMPLER_2D,35678)
assert.equal(gl.RGBA16F,34842)
assert.equal(gl.getParameter(gl.MAX_TEXTURE_SIZE),12288)
assert.equal(gl.getParameter(gl.MAX_3D_TEXTURE_SIZE),1024)
assert.equal(gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),12)
assert.equal(gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS),24)
assert.equal(gl.getParameter(gl.MAX_VERTEX_ATTRIBS),23)
assert.equal(gl.getParameter(gl.MAX_VARYING_VECTORS),17)
assert.equal(gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS),2048)
assert.equal(gl.getParameter(gl.MAX_SAMPLES),0)
assert.equal(gl.getContextAttributes().antialias,false)
assert.equal(gl.getContextAttributes().alpha,true)
assert.equal(gl.getShaderPrecisionFormat(gl.VERTEX_SHADER,gl.HIGH_FLOAT).precision,23)
assert.equal(gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision,23)
assert.equal(gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_INT).precision,0)
const af=gl.getExtension('EXT_texture_filter_anisotropic')
assert.equal(gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT),16)
assert.equal(af.TEXTURE_MAX_ANISOTROPY_EXT,34046)
assert.equal(af,gl.getExtension('ext_texture_filter_anisotropic'))
for(const name of gl.getSupportedExtensions())assert.ok(gl.getExtension(name))
for(const name of ['EXT_color_buffer_float','EXT_color_buffer_half_float','OES_texture_float_linear'])assert.ok(gl.getExtension(name))
for(const name of ['WEBGL_multi_draw','WEBGL_clip_cull_distance','EXT_clip_control','KHR_parallel_shader_compile','unknown','toString']){
  assert.equal(gl.getExtension(name),null)
}
assert.equal(gl.getParameter(gl.COMPRESSED_TEXTURE_FORMATS).length,8)
assert.equal(gl.getExtension('WEBGL_compressed_texture_s3tc').COMPRESSED_RGBA_S3TC_DXT5_EXT,33779)
const small=context(canvas,{features:new Set()})
assert.equal(small.getExtension('OES_texture_float_linear'),null)
assert.equal(small.getExtension('WEBGL_compressed_texture_s3tc'),null)
const support=gl.getSupportedExtensions()
support.length=0
assert.ok(gl.getSupportedExtensions().length)
assert.equal(gl.drawingBufferWidth,1160)
assert.deepEqual([...gl.getParameter(gl.VIEWPORT)],[0,0,1160,650])
gl.getParameter(gl.VIEWPORT).fill(8)
assert.equal(gl.getParameter(gl.VIEWPORT)[0],0)
canvas.width=1690;canvas.height=790
assert.equal(gl.drawingBufferWidth,1690);assert.equal(gl.drawingBufferHeight,790)
const mirror=[]
Object.assign(gl,{viewport(...args){mirror.push(args)},scissor(...args){mirror.push(args)},pixelStorei(...args){mirror.push(args)}})
gl.viewport(3,8,640,320)
gl.scissor(4,7,601,300)
gl.pixelStorei(gl.UNPACK_SKIP_IMAGES,8)
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,1)
assert.equal(mirror.length,4)
assert.deepEqual([...gl.getParameter(gl.VIEWPORT)],mirror[0])
assert.deepEqual([...gl.getParameter(gl.SCISSOR_BOX)],mirror[1])
assert.equal(gl.getParameter(gl.UNPACK_SKIP_IMAGES),8)
assert.equal(gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL),true)
assert.equal(gl.getParameter(gl.UNPACK_ALIGNMENT),4)
gl.drawBuffers([gl.COLOR_ATTACHMENT0])
assert.equal(gl.getParameter(gl.DRAW_BUFFER0),gl.COLOR_ATTACHMENT0)
gl.drawBuffers([gl.BACK])
assert.equal(gl.getParameter(gl.DRAW_BUFFER0),gl.BACK)
gl.clearStencil(7);gl.stencilMask(-1)
assert.equal(gl.getParameter(gl.STENCIL_CLEAR_VALUE),7)
assert.equal(gl.getParameter(gl.STENCIL_WRITEMASK),4294967295)
for(const op of [()=>gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT0+1]),()=>gl.getParameter(0xffffff),
  ()=>gl.getShaderPrecisionFormat(gl.VERTEX_SHADER,8),()=>gl.pixelStorei(0xabcde,1),()=>gl.readPixels(),()=>gl.lineWidth(3)])
  assert.throws(op,/WebGPU scene driver does not support/)
assert.equal(gl.isContextLost(),false)
assert.equal(gl.getError(),gl.NO_ERROR)
lose({reason:'destroyed'})
await device.lost
assert.equal(gl.isContextLost(),true)
assert.equal(gl.getError(),gl.CONTEXT_LOST_WEBGL)
assert.equal(requested,0)
console.log('WebGPU-only scene driver capability, state, unsupported-operation and loss tests passed')
