// Exercise the real lighting worker with a stalled adapter, low memory,
// failed readback and device loss. All fallback frames must be exactly
// the same as the opt-out path, including one already in flight.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {fixture,sources,module} from './radiance-fixture.mjs'

const read=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const bridges=JSON.parse(read('bridges')),freeways=read('freeways')
const {angles,options}=fixture(0,true)
const centre={x:545,z:180,y:66}
let id=0,disposals=0
const results=[]
globalThis.self={postMessage:msg=>results.push(msg)}
globalThis.GPUBufferUsage={STORAGE:1,COPY_DST:2,COPY_SRC:4,MAP_READ:8,UNIFORM:16}
globalThis.GPUMapMode={READ:1}
globalThis.GPUShaderStage={COMPUTE:4}
await import('../src/auckland/lighting-worker.js')
const post=data=>self.onmessage({data})
const turn=()=>new Promise(done=>setImmediate(done))
function setup(gpu,enabled=true){
  Object.defineProperty(navigator,'gpu',{value:gpu,configurable:true})
  return post({task:'setup',bridges,freeways,module,angles,options:{...options,webgpu:enabled}})
}
const request=source=>post({task:'light',centre,source,id:++id})
function result(status){
  const reply=results.shift()
  assert(reply&&!reply.error,reply?.error)
  assert.equal(reply.backend,'wasm')
  assert.equal(reply.gpuStatus,status)
  assert.equal(reply.pixels.byteLength,16*options.n*options.n*options.h)
  return reply
}
await setup({requestAdapter(){throw Error('GPU touched when disabled')}},false)
await post({task:'insert',raw:read('sheets/0_0'),roofData:read('roofs/0_0'),gradeData:read('earth/0_0')})
const expected=[]
for(const source of sources){
  await request(source)
  expected.push(result('disabled').pixels)
}
// A fixed grid can be reused for new sunlight but not for a change
// in tree cover. The original summer voxels must be recoverable.
for(const [day,reuse] of [[46,true],[193,false],[193,true],[46,false]]){
  await post({task:'light',centre,day,source:sources[0],id:++id})
  const reply=result('disabled')
  assert.equal(reply.reused,reuse)
  if(day===46)assert.deepEqual(reply.pixels,expected[0])
}
async function verify(i,status){
  await request(sources[i])
  const reply=result(status)
  assert.deepEqual(reply.pixels,expected[i])
  return reply
}

await setup(undefined)
await verify(0,'unsupported')
let resume
await setup({requestAdapter:()=>new Promise(done=>{resume=done})})
await verify(0,'starting')
resume(null)
await turn()
await verify(1,'fallback')

function fakeGPU(mode){
  const noop=()=>{}
  let lost
  const device={
    lost:new Promise(done=>{lost=done}),
    limits:{minUniformBufferOffsetAlignment:256,maxStorageBufferBindingSize:1<<27,maxBufferSize:1<<28},
    queue:{writeBuffer:noop,submit:noop,onSubmittedWorkDone:async()=>{}},
    destroy:()=>disposals++,addEventListener:noop,
    pushErrorScope:noop,popErrorScope:async()=>mode==='memory'?{message:'out of memory'}:null,
    createBindGroupLayout:noop,createPipelineLayout:noop,createShaderModule:noop,
    createComputePipelineAsync:async()=>({}),createBindGroup:noop,
    createCommandEncoder:()=>({
      beginComputePass:()=>({setPipeline:noop,setBindGroup:noop,dispatchWorkgroups:noop,end:noop}),
      copyBufferToBuffer:noop,finish:noop
    }),
    createBuffer:({size})=>({
      size,
      mapAsync(){
        if(mode==='readback')return Promise.reject(Error('failed readback'))
        lost({message:'device lost'})
        return new Promise(()=>{})
      }
    })
  }
  return {requestAdapter:async()=>({requestDevice:async()=>device})}
}
for(const mode of ['memory','readback','lost']){
  await setup(fakeGPU(mode))
  await turn()
  await verify(0,mode==='memory'?'fallback':'ready')
  const current=request(sources[1])
  // Sheet invalidation during mapping must precede the next request.
  await post({task:'free',key:'not-loaded'})
  await request(sources[2])
  await current
  const failed=result('fallback'),next=result('fallback')
  assert.match(failed.gpuError,/out of memory|readback|device lost/)
  assert.deepEqual(failed.pixels,expected[1])
  assert.deepEqual(next.pixels,expected[2])
  assert.equal(next.id,failed.id+1)
  assert(failed.reused&&!next.reused)
  await verify(3,'fallback')
}
assert.equal(disposals,3)
assert.equal(results.length,0)
console.log('Lighting worker fallback matched WASM through',id,'ordered frames')
