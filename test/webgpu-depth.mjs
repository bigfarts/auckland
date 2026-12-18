import assert from 'node:assert/strict'
import {programs} from '../src/webgpu/programs.js'
import {sampledDepth} from '../scripts/auckland/webgpu-depth.mjs'

const names=['depth','zmap','zMap','lampDepth','reflectedDepth','elevation','depthMap']
for(const name of names){
  const cube=name==='depthMap',explicit=cube||name==='lampDepth'
  const kind=cube?'samplerCube':'sampler2D'
  const texture='aku_'+name+'_tex',sampler='aku_'+name+'_smp'
  const dimension=cube?'cube':'2d'
  const spec={name,kind,comparison:false,depth:false}
  const input=`var ${texture}: texture_${dimension}<f32>;
var ${sampler}: sampler;
let _e20 = textureSample${explicit?'Level':''}(${texture}, ${sampler}, _e13${explicit?', 0f':''});
let _e22 = textureSample(${texture}, ${sampler}, normalize(_e19));`
  const result=sampledDepth(input,[spec])
  assert.ok(result.includes('texture_depth_'+dimension))
  assert.equal(spec.depth,true)
  assert.equal(spec.comparison,false)
  assert.equal((result.match(/vec4f\(textureSample/g)||[]).length,2)
  assert.equal(result.includes(', 0i),'),explicit)
  assert.equal(sampledDepth(result,[spec]),result)
  assert.throws(()=>sampledDepth(input+'\nlet x = textureLoad('+texture+', p, 0);',[{...spec,depth:false}]),
    /Unhandled depth access/)
}
const sky={name:'weatherSky',kind:'sampler2D'}
const shadow={name:'canopy',kind:'sampler2DShadow',depth:true,comparison:true}
const other='let colour=textureSample(sky,linearSampler,uv); let z=textureSampleCompareLevel(map,s,q,v);'
assert.equal(sampledDepth(other,[sky,shadow]),other)
assert.equal(sky.depth,undefined)
assert.equal(shadow.comparison,true)
// Chrome validates the declared sampler binding even if the chosen
// sampler happens to use nearest filtering. Exercise the linked program.
globalThis.GPUShaderStage={VERTEX:1,FRAGMENT:2}
globalThis.GPUBufferUsage={UNIFORM:64,COPY_DST:8}
const gl={SAMPLER_2D:35678,SAMPLER_CUBE:35680,SAMPLER_2D_SHADOW:35682}
let layout
const device={
  createBuffer(){return {}},createBindGroup({entries}){return entries},
  createBindGroupLayout({entries}){return entries},
  createPipelineLayout({bindGroupLayouts}){layout=bindGroupLayouts[1];return {}}
}
const sources=[
  {...sky,binding:0,sampler:1},
  {...shadow,binding:2,sampler:3},
  {kind:'sampler2D',name:'reflectedDepth',depth:true,binding:44,sampler:45},
  {kind:'samplerCube',name:'depthMap',depth:true,binding:46,sampler:47}
]
const library={programs:{'v-f':[{attributes:[],textures:[]},{textures:sources}]}}
// A material can be drawn many times without rebinding its textures.
// Its reads still have to be tracked each time for subsequent writes.
const slots=Array.from({length:5},(_,i)=>({key:'binding'+i,view:{i},sampler:{}}))
let resolves=0
const maps={resolve(unit){resolves++;return slots[unit]}}
const api=programs(gl,device,library,maps,message=>assert.fail(message),{})
const p=api.hooks.createProgram()
p.shaders=[{key:'v'},{key:'f'}]
api.hooks.linkProgram(p)
const types=layout.map(e=>e.sampler?.type||e.texture.sampleType)
assert.deepEqual(types,['float','filtering','depth','comparison','depth','non-filtering','depth','non-filtering'])
const h=api.hooks
h.useProgram(p)
const program=api.ready()
for(const [unit,s] of sources.entries())h.uniform1i(h.getUniformLocation(p,s.name),unit)
const first=api.reads(program)
assert.equal(api.reads(program),first)
assert.equal(resolves,2*sources.length)
const uniform=h.getUniformLocation(p,'reflectedDepth')
h.uniform1i(uniform,4)
assert.equal(api.reads(program)[4].resource,slots[4].view)
h.uniform1i(uniform,2)
assert.equal(api.reads(program),first)
slots[2]={key:'sampler change',view:slots[2].view,sampler:{}}
const next=api.reads(program)
assert.notEqual(next,first)
assert.equal(next[4].resource,first[4].resource)
assert.equal(next[5].resource,slots[2].sampler)
assert.equal(api.reads(program),next)
console.log('Direct WebGPU depth, cube and comparison sampling contracts passed')
