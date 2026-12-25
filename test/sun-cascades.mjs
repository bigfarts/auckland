// Compare the actual WGSL cascade weights with the two independent
// light-camera coordinates and the worst-case movement between updates.
import assert from 'node:assert/strict'
import {sunRange,filteredSun,filteredSunTreeBush,staticBeam,staticBeamTreeBush} from '../src/wgsl/surfaces/light-functions.wgsl.js'

for(const receiver of [staticBeam,staticBeamTreeBush]){
  assert(receiver.includes(sunRange))
  assert.match(receiver,/sunRange\(viewToWorldRotation\(\) \* view, scene.solarAxis\)/)
}
for(const sample of [filteredSun,filteredSunTreeBush]){
  assert.match(sample,/>= 36f\*36f/)
}

const count=384,rows=64
const source=`
${sunRange}
@group(0) @binding(0) var<storage,read_write> values: array<f32>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id:vec3u) {
    let n = f32(id.y);
    let sun = normalize(vec3f(sin(n*1.34f), 0.57f + 0.42f*cos(n), cos(n*1.34f)));
    let offset = normalize(vec3f(cos(n*2.27f), sin(n*1.219f), sin(n*2.27f))) * (0.1f*f32(id.x));
    values[id.y*${count}u+id.x] = sunRange(offset,sun);
}
`
async function run({source,count,rows}){
  const device=await (await navigator.gpu.requestAdapter()).requestDevice()
  try{
    const module=device.createShaderModule({code:source})
    const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'main'}})
    const size=4*count*rows
    const output=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
    const read=device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
      entries:[{binding:0,resource:{buffer:output}}]})
    const encoder=device.createCommandEncoder(),pass=encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0,group)
    pass.dispatchWorkgroups(count/64,rows)
    pass.end()
    encoder.copyBufferToBuffer(output,0,read,0,size)
    device.queue.submit([encoder.finish()])
    await read.mapAsync(GPUMapMode.READ)
    return Array.from(new Float32Array(read.getMappedRange()))
  }finally{device.destroy()}
}

const args={source,count,rows}
const samples=globalThis.navigator?.gpu?await run(args):await (await import('./webgpu-probe.mjs')).probe('',run,args)
const {cos,sin,hypot,abs,max,min}=Math
const unit=a=>a.map(x=>x/hypot(...a))
const dot=(u,v)=>u.reduce((s,x,i)=>s+x*v[i],0)
function fade(a,b,t){
  const x=max(0,min(1,(t*t-a*a)/(b*b-a*a)))
  return x*x*(3-2*x)
}
let extended=0,error=0,margin=31
for(let n=0;n<rows;n++){
  const [x,y,z]=unit([sin(n*1.34),.57+.42*cos(n),cos(n*1.34)])
  const h=unit([y,-x,0]),v=[-z*h[1],z*h[0],x*h[1]-y*h[0]]
  const view=unit([cos(n*2.27),sin(n*1.219),sin(n*2.27)])
  let last=0
  for(let i=0;i<count;i++){
    const d=.1*i
    const side=max(abs(dot(h,view)),abs(dot(v,view)))*d
    const mix=samples[n*count+i]
    error=max(error,abs(mix-max(fade(21.4,24.8,side),fade(28,36,d))))
    if(mix<1){
      // Cache travel plus one diagonal half texel, bias and the largest
      // Vogel offset (solar radius times the 41 m separation cap).
      margin=min(margin,31-side-5.75-.012-.015-.0048*41)
      if(i===270)extended++
    }
    if(i<214)assert.equal(mix,0)
    if(i>=360)assert.equal(mix,1)
    assert(mix>=last-.0001&&mix-last<.048)
    last=mix
  }
}
assert(error<.0005&&margin>.2&&extended>16)
console.log({count:samples.length,extended,error,margin})
