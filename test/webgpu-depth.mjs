import assert from 'node:assert/strict'
import {programs} from '../src/webgpu/programs.js'
import {createLibrary} from '../src/wgsl/index.js'

const library=createLibrary()
function sampled(pass){
  const {pair}=library.select({wgslProgram:pass})
  const textures=pair.flatMap(stage=>stage.textures)
  return Object.fromEntries(textures.map(t=>[t.name,t]))
}
const pond=sampled('vegetation/pond'),street=sampled('reflections/street')
assert(pond.worldSun.depth&&pond.worldSun.comparison)
assert(pond.reflectedDepth.depth&&!pond.reflectedDepth.comparison)
assert(!pond.sky.depth&&!pond.sky.comparison)
assert(street.depthMap.depth&&!street.depthMap.comparison)
assert.equal(street.depthMap.kind,'samplerCube')

// Test the real materials through the draw adapter. The resource type must
// follow the WGSL declaration even when two surfaces use the same filter.
globalThis.GPUShaderStage={VERTEX:1,FRAGMENT:2}
globalThis.GPUBufferUsage={UNIFORM:64,COPY_DST:8}
const tags=['FLOAT','FLOAT_VEC2','FLOAT_VEC3','FLOAT_VEC4','INT','BOOL','FLOAT_MAT3','FLOAT_MAT4',
  'SAMPLER_2D','SAMPLER_CUBE','SAMPLER_2D_SHADOW','SAMPLER_2D_ARRAY','SAMPLER_3D']
const gl=Object.fromEntries(tags.map((k,i)=>[k,i+1]))
let layout
const device={
  createBuffer(){return {}},createBindGroup({entries}){return entries},
  createBindGroupLayout({entries}){return entries},
  createPipelineLayout({bindGroupLayouts}){layout=bindGroupLayouts[1];return {}}
}
const sources=Object.values(pond)
const slots=Array.from({length:sources.length+1},(_,i)=>({key:'binding'+i,view:{i},sampler:{}}))
let resolves=0
const maps={resolve(unit){resolves++;return slots[unit]}}
const api=programs(gl,device,maps,message=>assert.fail(message),{})
const h=api.hooks
function types(t){
  const at=b=>layout.find(e=>e.binding===b)
  return [at(t.binding).texture.sampleType,at(t.sampler).sampler.type]
}
h.createWGSLProgram({wgslProgram:'reflections/street'})
assert.deepEqual(types(street.depthMap),['depth','non-filtering'])
const p=h.createWGSLProgram({wgslProgram:'vegetation/pond'})
assert.deepEqual(types(pond.sky),['float','filtering'])
assert.deepEqual(types(pond.worldSun),['depth','comparison'])
assert.deepEqual(types(pond.reflectedDepth),['depth','non-filtering'])
h.useProgram(p)
const program=api.ready()
for(const [unit,s] of sources.entries())h.uniform1i(h.getUniformLocation(p,s.name),unit)
const first=api.reads(program)
assert.equal(api.reads(program),first)
assert.equal(resolves,2*sources.length)
const unit=sources.indexOf(pond.reflectedDepth),{binding,sampler}=pond.reflectedDepth
const resource=(list,k)=>list.find(b=>b.binding===k).resource
const uniform=h.getUniformLocation(p,'reflectedDepth')
h.uniform1i(uniform,sources.length)
assert.equal(resource(api.reads(program),binding),slots.at(-1).view)
h.uniform1i(uniform,unit)
assert.equal(api.reads(program),first)
slots[unit]={key:'sampler change',view:slots[unit].view,sampler:{}}
const next=api.reads(program)
assert.notEqual(next,first)
assert.equal(resource(next,binding),resource(first,binding))
assert.equal(resource(next,sampler),slots[unit].sampler)
assert.equal(api.reads(program),next)
console.log('Depth, cube and comparison sampling and binding reuse passed')
