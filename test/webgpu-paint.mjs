// Exercise the live paint-coordinate expression on the GPU, including
// walls perpendicular to x + z and a moving camera in both directions.
import assert from 'node:assert/strict'
import {paintAxis,paintFinish} from '../src/wgsl/surfaces/street-functions.wgsl.js'
import {finishSources} from './wgsl-finish.mjs'

export async function paintDirections(page){
  const sources=finishSources('clapboards')
  for(const {fragment} of sources)assert(fragment.includes(paintAxis))
  assert(paintFinish.includes(paintAxis))
  const source=`
    struct View {viewMatrix: mat3x3f}
    struct Face {site: vec3f, vNormal: vec3f}
    @group(0) @binding(0) var<storage,read_write> result: array<vec4f>;
    fn project(scene: View,fragmentIn: Face) -> vec2f {
        ${paintAxis}
        return surface;
    }
    @compute @workgroup_size(64)
    fn measure(@builtin(global_invocation_id) id: vec3u) {
        let theta = f32(id.x % 1440u) * (3.141592654 / 720.0);
        let turn = f32(id.x / 1440u) * 1.713113;
        let X = vec3f(cos(turn), 0f, sin(turn));
        let Z = vec3f(-X.z, 0f, X.x);
        let Y = vec3f(0f, 1f, 0f);
        let scene = View(mat3x3f(X, Y, Z));
        let tangent = vec3f(cos(theta), 0f, sin(theta));
        let normal = scene.viewMatrix * vec3f(-tangent.z, 0f, tangent.x);
        let start = vec3f(11502.125, 2.75, -11803.25);
        let origin = project(scene,Face(start,normal));
        let along = project(scene,Face(start + tangent,normal)) - origin;
        let up = project(scene,Face(start + Y,normal)) - origin;
        let reverse = project(scene,Face(start,-normal));
        result[id.x] = vec4f(origin.x, abs(along.x), up.y, distance(origin, reverse));
    }
  `
  const stats=await page.evaluate(async source=>{
    const n=1440*8,size=n*16
    const shader=device.createShaderModule({code:source})
    const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module:shader,entryPoint:'measure'}})
    const output=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
    const copy=device.createBuffer({size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    const encoder=device.createCommandEncoder()
    const pass=encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0,device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:output}}]}))
    pass.dispatchWorkgroups(n/64)
    pass.end()
    encoder.copyBufferToBuffer(output,0,copy,0,size)
    device.queue.submit([encoder.finish()])
    await copy.mapAsync(GPUMapMode.READ)
    const v=new Float32Array(copy.getMappedRange())
    let invalid=0,min=Infinity,max=0
    for(let i=0;i<v.length;i+=4){
      if(v[i]!==v[i%(1440*4)]||v[i+2]!==1||v[i+3]!==0)invalid++
      min=Math.min(min,v[i+1])
      max=Math.max(max,v[i+1])
    }
    copy.unmap()
    output.destroy()
    copy.destroy()
    return {n,invalid,min,max}
  },source)
  assert.equal(stats.invalid,0,'Changing the camera or face direction changed the weathering')
  assert(stats.min>.962&&stats.max<1.419,'Lost the grain along a wall '+JSON.stringify(stats))
  console.log('Paint projection',stats)
}
