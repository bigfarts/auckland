// node test/house-daylight.mjs
// Exercise the exact room lighting used in domestic glass. The three
// channels isolate direct sun, sky and indirect bounce respectively.
import assert from 'node:assert/strict'
import {roomDaylight} from '../src/wgsl/surfaces/facades-frag.wgsl.js'
import {finishSources} from './wgsl-finish.mjs'

for(const {fragment} of finishSources('Auckland domestic casements')){
  assert(fragment.includes(roomDaylight))
  const receivers=fragment.match(/roomIrradiance\(room, .+\);/g)
  for(const depth of ['back','frontD','fitM.z'])assert(receivers.some(call=>call.endsWith(', '+depth+');')))
}
const source=`
${roomDaylight}
struct Case {
    pane: vec4f,
    receiver: vec4f,
    sun: vec4f,
    cloth: vec4f,
}
@group(0) @binding(0) var<storage, read> tests: array<Case>;
@group(0) @binding(1) var<storage, read_write> samples: array<vec4f>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
    if (id.x >= arrayLength(&tests)) { return; }
    let row = tests[id.x];
    let pane = RoomAperture(row.pane.xy, row.pane.z, row.receiver.w, row.pane.w);
    let light = RoomLight(pane, vec3f(0,1,0), vec3f(0,0,1), vec3f(1,0,0), row.sun.xy,
        row.cloth, row.sun.z, row.sun.w);
    samples[id.x] = vec4f(roomIrradiance(light, row.receiver.xy, row.receiver.z), 1);
}
`

async function run({source,rows}){
  const adapter=await navigator.gpu.requestAdapter()
  const device=await adapter.requestDevice()
  try{
    const input=new Float32Array(rows.flat())
    const size=rows.length*16
    const cases=device.createBuffer({size:input.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
    const out=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
    const result=device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    device.queue.writeBuffer(cases,0,input)
    const module=device.createShaderModule({code:source})
    const kernel=device.createComputePipeline({layout:'auto',compute:{module,entryPoint:'main'}})
    const group=device.createBindGroup({layout:kernel.getBindGroupLayout(0),entries:[
      {binding:0,resource:{buffer:cases}},{binding:1,resource:{buffer:out}}
    ]})
    const encoder=device.createCommandEncoder()
    const pass=encoder.beginComputePass()
    pass.setPipeline(kernel)
    pass.setBindGroup(0,group)
    pass.dispatchWorkgroups(Math.ceil(rows.length/64))
    pass.end()
    encoder.copyBufferToBuffer(out,0,result,0,size)
    device.queue.submit([encoder.finish()])
    await result.mapAsync(GPUMapMode.READ)
    return Array.from(new Float32Array(result.getMappedRange()))
  }finally{device.destroy()}
}

// Independently integrate the Lambertian view factor over the rectangle.
function reference([w,h,,,x,y,d]){
  const n=72
  let sum=0
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=(i+.5)*w/n-w*.5-x,v=(j+.5)*h/n-h*.5-y
    sum+=d*d/(d*d+u*u+v*v)**2
  }
  return sum*w*h/(Math.PI*n*n)
}
const rows=[]
for(const [w,h] of [[.68,.84],[1.5,1.8],[2.64,1.7],[3.3,2.08]]){
  for(const depth of [1.1,1.55,2.11,3.4,4.25])for(const x of [0,.35,.65,1.3,2.25]){
    for(const y of [0,.35,.65,1.1])rows.push([w,h,1,0,x,y,depth,0,0,0,0,.004,-3,-3,3,3])
  }
}
const count=rows.length
// A 2.4 x 1.8 m opening, 56 mm centre mullion, a transom at 75%
// and a partly drawn blind. Both an armchair and a back wall should
// see their shadows shift by the sun slope times receiver depth.
for(const depth of [1.2,3.4]){
  for(const [x,y] of [[-.3,.2],[0,.2],[.3,.45],[.3,.64],[1.36,0]]){
    rows.push([2.4,1.8,2,.75,x-depth*.19,y-depth*.16,depth,0,.19,.16,.08,.002,-1.2,-.9,1.2,.52])
  }
  rows.push([2.4,1.8,1,0,-.45,.24,depth,.3125,0,0,0,.002,-2,-2,2,2])
}
const data=globalThis.navigator?.gpu?await run({source,rows}):
  await (await import('./webgpu-probe.mjs')).probe('',run,{source,rows})
let worst=0,total=0
for(const [i,row] of rows.entries()){
  const [direct,sky,bounce]=data.slice(i*4,i*4+3)
  assert.equal(bounce,1)
  assert(direct>=0&&direct<=1&&sky>0&&sky<1)
  if(i<count){
    const delta=Math.abs(sky-reference(row))
    worst=Math.max(worst,delta)
    total+=delta
  }else{
    const expected=[1,0,0,.08,0,0][(i-count)%6]
    assert(Math.abs(direct-expected)<.001,'sun visibility at '+row.slice(4,7))
  }
}
assert(worst<.011&&total/count<.0015)
console.log({receivers:count,shadows:rows.length-count,worst,mean:total/count})
