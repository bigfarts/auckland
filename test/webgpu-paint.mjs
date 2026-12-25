// Exercise the live paint-coordinate expression on the GPU, including
// walls perpendicular to x + z and a moving camera in both directions.
import assert from 'node:assert/strict'
import {pow2,pow4,distributionGGX,visibilityGGXSmithCorrelated} from '../src/wgsl/surfaces/light-functions.wgsl.js'
import {paintAxis,paintFinish,paintEnergy,paintReflection} from '../src/wgsl/surfaces/street-functions.wgsl.js'
import {finishSources} from './wgsl-finish.mjs'

export async function paintDirections(page){
  const sources=finishSources('clapboards')
  for(const {fragment} of sources)assert(fragment.includes(paintAxis))
  assert(paintFinish.includes(paintAxis))
  const finishes=finishSources('timber lamp curvature').filter(s=>s.name.endsWith('curvature'))
  assert.equal(finishes.length,2)
  for(const {fragment} of finishes){
    assert(fragment.includes(paintEnergy)&&fragment.includes(paintReflection))
  }
  const source=`
    ${pow2}
    ${pow4}
    ${distributionGGX}
    ${visibilityGGXSmithCorrelated}
    ${paintEnergy}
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
        if (id.x >= 1024u) { return; }
        // Independently integrate sunlight over the hemisphere. Sample GGX
        // half-vectors and divide each incoming ray by its probability density.
        let nv = f32(id.x % 64u) / 63f;
        let rough = 0.43f + 0.35f * f32(id.x / 64u) / 15f;
        let a = rough * rough;
        let n = vec3f(0f, 0f, 1f);
        let eye = vec3f(sqrt(1f - nv * nv), 0f, nv);
        var sum = 0f;
        for (var j = 0; j < 96; j++) {
            let u = (f32(j) + 0.5f) / 96f;
            let nh = sqrt((1f - u) / (1f + (a * a - 1f) * u));
            let radius = sqrt(1f - nh * nh);
            let inv = 4f / (D_GGX(a, nh) * nh);
            for (var k = 0; k < 96; k++) {
                let t = (f32(k) + 0.5f) * (6.28318531f / 96f);
                let h = vec3f(radius * cos(t), radius * sin(t), nh);
                let sun = reflect(-eye, h);
                if (sun.z > 0f) { sum += inv * dot(eye, h) * paintGlint(n, eye, sun, rough); }
            }
        }
        result[id.x + 11520u] = vec4f(paintEnergy(nv, rough), sum / 9216f,
            paintGlint(n, eye, -eye, rough), paintGlint(n, eye, -n, rough));
    }
  `
  const stats=await page.evaluate(async source=>{
    const n=1440*8,size=(n+1024)*16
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
    for(let i=0;i<4*n;i+=4){
      if(v[i]!==v[i%(1440*4)]||v[i+2]!==1||v[i+3]!==0)invalid++
      min=Math.min(min,v[i+1])
      max=Math.max(max,v[i+1])
    }
    let error=0
    for(let i=4*n;i<v.length;i+=4){
      if(!(v[i]>0&&v[i]<.31)||v[i+2]!==0||v[i+3]!==0)error=Infinity
      error=Math.max(error,Math.abs(v[i]-v[i+1]))
    }
    copy.unmap()
    output.destroy()
    copy.destroy()
    return {n,invalid,min,max,error}
  },source)
  assert.equal(stats.invalid,0,'Changing the camera or face direction changed the weathering')
  assert(stats.min>.962&&stats.max<1.419,'Lost the grain along a wall '+JSON.stringify(stats))
  assert(stats.error<.0052,'Paint hemispherical reflectance '+stats.error)
  console.log('Paint projection',stats)
}
