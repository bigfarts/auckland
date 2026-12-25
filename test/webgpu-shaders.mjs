// Exercise the exact source and parameter packing used by the isolated
// WebGPU browser probes. This part runs on Node without Chrome or a GPU.
import assert from 'node:assert/strict'
import {shaders} from './webgpu-probe.mjs'
import {uniformBytes} from './webgpu-target.mjs'
import {contactLight,depthNormal} from '../src/wgsl/contact-light.wgsl.js'
import {viewDepth} from '../src/wgsl/film.wgsl.js'
import {waveField,waveHeight,waveSlopes} from '../src/wgsl/waves.wgsl.js'

const cases=shaders()
assert.deepEqual(Object.keys(cases),['water','contact6','contact12','contact16','foldedIron','penumbra','cameraRamp','groundImprint'])
assert.deepEqual(shaders('water'),{water:cases.water})
assert.throws(()=>shaders('missing'),/Unknown WebGPU probe/)

for(const {vertex,fragment,textures,block} of Object.values(cases)){
  assert.match(vertex,/@vertex\s+fn main\(/)
  assert.match(fragment,/@fragment\s+fn main\(/)
  // Each probe has a flat uniform struct with only these natural layouts.
  const types={f32:[4,4],u32:[4,4],vec2f:[8,8],vec3f:[16,12],vec4f:[16,16],mat4x4f:[16,64]}
  const struct=fragment.match(/struct\s+\w+\s*\{([^}]*)\}/)[1]
  const fields=[...struct.matchAll(/(\w+):\s*(\w+),/g)]
  assert.equal(fields.length,block.fields.length)
  let offset=0,alignment=1
  for(const [i,[,name,type]] of fields.entries()){
    const [align,size]=types[type]
    alignment=Math.max(alignment,align)
    offset=Math.ceil(offset/align)*align
    assert.equal(block.fields[i].name,name)
    assert.equal(block.fields[i].offset,offset,name)
    assert.equal(block.fields[i].type==='u32',type==='u32',name)
    offset+=size
  }
  assert.equal(block.byteLength,Math.ceil(offset/alignment)*alignment)

  const bindings=[...fragment.matchAll(/@group\((\d+)\)\s+@binding\((\d+)\)\s+var(?:<uniform>)?\s+(\w+):\s*(\S+);/g)]
  const expected=new Map()
  for(const {name,binding,sampler,comparison} of textures){
    const type=comparison?'texture_depth_2d':name==='spectrum'?'texture_2d_array<f32>':'texture_2d<f32>'
    expected.set(binding,[name,type])
    expected.set(sampler,[name.replace(/Texture$/,'')+'Sampler',comparison?'sampler_comparison':'sampler'])
  }
  assert.equal(bindings.length,1+2*textures.length)
  for(const [,group,num,name,type] of bindings){
    if(group==='0')assert.equal(Number(num),block.binding)
    else{
      assert.equal(group,'1')
      assert.deepEqual(expected.get(Number(num)),[name,type])
      expected.delete(Number(num))
    }
  }
  assert.equal(expected.size,0)
}

// Read the bytes as the WGSL uniform struct does. A flag written as the
// float 1.0 or a vec3 packed across a 16-byte boundary must fail here.
const {water}=cases
for(const chunk of [waveField,waveHeight,waveSlopes])assert(water.fragment.includes(chunk))
const sea=uniformBytes(water.block,{isChoppy:true,time:1.5,weatherMode:1,windVector:[4,-3]})
assert.equal(sea.byteLength,24)
assert.equal(new Uint32Array(sea)[0],1)
assert.deepEqual([...new Float32Array(sea,4)],[1,4,-3,1.5,0])
assert.throws(()=>uniformBytes(water.block,{}),/Missing probe parameter/)

for(const samples of [6,12,16]){
  const {fragment,block}=cases['contact'+samples]
  for(const chunk of [contactLight,depthNormal,viewDepth])assert(fragment.includes(chunk))
  assert(fragment.includes('const sampleCount: i32 = '+samples+';'))
  const wall=uniformBytes(block,{travelFrame:true,linearOutput:false,
    light:[-.5,0,-.75],solarFlux:[1,.75,.25]})
  assert.equal(wall.byteLength,144)
  assert.deepEqual([...new Uint32Array(wall,0,2)],[1,0])
  assert.deepEqual([...new Float32Array(wall,8,6)],[1/512,1/128,.768,.192,.072,19700].map(Math.fround))
  assert.deepEqual([...new Float32Array(wall,32,12)],[0,0,1,1,-.5,0,-.75,0,1,.75,.25,0])
  assert.deepEqual([...new Float32Array(wall,80)],[...Array(12).fill(0),.5,.5,.5,1])
}
const panels=uniformBytes(cases.foldedIron.block,{span:190})
assert.equal(new Float32Array(panels)[0],190)
console.log('WebGPU water, contact, roofing, camera and shadow probe sources, texture slots and uniform buffers passed')
