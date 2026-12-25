// node test/brick-pointing.mjs
import assert from 'node:assert/strict'
import {veneerUV} from '../src/auckland/architecture-veneer.js'
import {pointingCore} from '../src/wgsl/surfaces/street-frag.wgsl.js'
import {jointCoverage} from '../src/wgsl/surfaces/street-functions.wgsl.js'
import {finishSources} from './wgsl-finish.mjs'

for(const {fragment}of finishSources('Auckland clay veneer'))assert(fragment.includes(pointingCore))

// Project 1 m into the last firing lot, all the way through float32 UV
// storage. Use that increment to set the derivatives for an oblique face.
const mm=[75,80,85,86,110,120,125,130,145,160,165]
const gains=mm.map(height=>{
  const p={modern:true,salt:15,brick:true,wallCourse:height*.001}
  const uv=Float32Array.from(veneerUV(p,-1,1,0,1))
  assert.equal(uv[1],4000)
  const gain=uv[5]-uv[1]
  assert(Math.abs(.086/gain-p.wallCourse)<.0001)
  return gain
})
const source=`
${jointCoverage}
${pointingCore}

@group(0) @binding(0) var<storage, read_write> samples: array<vec4f>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
    var gains = array<f32, ${gains.length}>(${gains.join(', ')});
    let bed = id.y % 2u == 0u;
    let gain = gains[id.y / 2u];
    let u = vec3f(0.6f, 0f, -0.8f);
    let v = vec3f(0f, 1f, 0f);
    let x = vec2f(0.0012f, -0.0023f);
    let y = vec2f(0.00013f, select(-0.0031f, 0.0031f, bed));
    let scale = vec2f(1f, gain);
    let axes = bondAxes(x * scale, y * scale, u * x.x + v * x.y, u * y.x + v * y.y);
    let axis = select(vec2f(1f, 0f), vec2f(0f, 1f), bed);
    let position = (f32(id.x) - 31.5f) * 0.0005f;
    let q = position * axis * scale * vec2f(1f, axes.scale);
    let cover = jointCoverage(length(q), 0.005f, 0.00025f);
    let point = ironedJoint(abs(q), -q, vec2f(0.00025f), 0.005f, 0.002f, axis * cover,
        0.97f * axis, 0.243f);
    let slope = dot(axes.across, u) * point.slope.x + dot(axes.up, v) * point.slope.y;
    let row = f32(id.x) - 32f;
    let offset = bondOffset(row + 2f, bed) - bondOffset(row, bed);
    samples[id.x + id.y * 64u] = vec4f(cover, slope, point.sun, offset);
}
`

async function sample({source,rows}){
  const device=await (await navigator.gpu.requestAdapter()).requestDevice()
  try{
    const module=device.createShaderModule({code:source})
    const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'main'}})
    const size=64*rows*16
    const output=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
    const read=device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
      entries:[{binding:0,resource:{buffer:output}}]})
    const encoder=device.createCommandEncoder()
    const pass=encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0,group)
    pass.dispatchWorkgroups(1,rows)
    pass.end()
    encoder.copyBufferToBuffer(output,0,read,0,size)
    device.queue.submit([encoder.finish()])
    await read.mapAsync(GPUMapMode.READ)
    return Array.from(new Float32Array(read.getMappedRange()))
  }finally{device.destroy()}
}
const args={source,rows:2*gains.length}
const result=globalThis.navigator?.gpu?await sample(args):
  await (await import('./webgpu-probe.mjs')).probe('',sample,args)
let worst=0
for(let row=0;row<args.rows;row++){
  let width=0,inward=0,outward=0
  for(let x=0;x<64;x++){
    const i=(row*64+x)*4
    const [coverage,slope,sun,offset]=result.slice(i,i+4)
    width+=coverage*.5
    if(x<32)inward-=slope*.5
    else outward+=slope*.5
    if(x===24)assert(sun>.99,'Lower lip should see grazing sun')
    if(x===32)assert(sun<.01,'Upper lip should block grazing sun')
    worst=Math.max(worst,Math.abs(offset)*1000)
  }
  assert(Math.abs(width-10)<.02,'The 10 mm joint stretched with a course')
  assert(Math.abs(inward-2)<.01&&Math.abs(outward-2)<.01,'The profile lost its 2 mm depth')
}
assert(worst<=3,'Vertical joints wander')
console.log({crossSections:args.rows,largestOffsetMm:worst})
