// node test/roof-projection.mjs
import assert from 'node:assert/strict'
import {ironStrips} from './iron-strips.mjs'
import {tileRelief} from '../src/auckland/architecture-tile-relief.js'
import {corrugateAxis} from '../src/wgsl/surfaces/facades-frag.wgsl.js'
import {panProjection} from '../src/wgsl/surfaces/street-frag.wgsl.js'
import {finishSources} from './wgsl-finish.mjs'

for(const {fragment} of finishSources('NZ interlocking tiles'))assert(fragment.includes(panProjection))

for(const {fragment} of finishSources('NZ long-run')){
  assert(fragment.includes(corrugateAxis))
  assert.match(fragment,/if \(!wide && span < 0\.32f\)/)
}
for(const {fragment} of finishSources('corrugatedIron'))assert(!fragment.includes(corrugateAxis))

// Find the leading edge of each column in the actual unfiltered map.
const n=512,normal=new Uint8Array(n*n*4)
tileRelief(n,new Uint8Array(normal.length),normal)
const seats=Array.from({length:8},(_,i)=>{
  const slope=y=>normal[4*((y+n)%n*n+64*i+32)+1]
  let low=0
  for(let j=-6;j<=6;j++)if(slope(j)<slope(low))low=j
  assert(slope(low)<40)
  return (1-low)/64
})
// Reference course length in mm, downslope tangent of view angle,
// horizontal location inside tile, and projected span in courses.
const views=[
  [326,0,.5,.013],[326,2.6,.5,.002],[326,2.6,.145,.033],
  [310,1.23,.5,.011],[342,3.5,.145,.15],[326,5.25,.5,.20],
  [326,10,.5,.05],[326,2,.5,.70]
]
const count=256,panRows=views.length*8,ironRows=32
const source=`
${panProjection}
${corrugateAxis}
@group(0) @binding(0) var<storage, read_write> samples: array<f32>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.y >= ${panRows+3}u) {
    let k = id.y - ${panRows+3}u;
    let index = k / 5u;
    let angle = -1.3f + 2.6f * f32(index) / ${ironRows-1}f;
    let altitude = 0.012f + 0.86f * f32(index / 2u) / ${ironRows/2-1}f;
    let light = vec2f(select(1f, -1f, index % 2u != 0u), altitude);
    let p = (f32(id.x) + 0.5f) / ${count}f;
    let wave = vec2f(0.01f, 0f);
    let w = ironWeight(wave, wave * (4.65f / 61f), 0.01f, angle);
    let shift = ironRay(p + 0.0217f, vec2f(angle, 3.5f), w);
    let step = k % 5u;
    let side = select(1f, -1f, index % 2u == 0u);
    let theta = 1.5707963268f * f32(index / 2u) / ${ironRows/2-1}f;
    let transfer = ironExchange(p, vec2f(side * sin(theta), cos(theta)));
    let result = array<f32, 5>(shift.x, shift.y, ironShade(p, light, 0.01f), transfer.x, transfer.y);
    samples[id.y * ${count}u + id.x] = result[step];
    return;
  }
  if (id.y >= ${panRows}u) {
    // Sweep pixel width, transverse eye angle and physical scale in turn.
    let t = f32(id.x) / ${count - 1}f;
    let k = id.y - ${panRows}u;
    let span = select(0.04f, 0.4f * t + 0.001f, k == 0u);
    let angle = select(0.6f, -1.6f * t, k == 1u);
    let pitch = 4.65f / 61f + select(0f, 0.01f * t, k == 2u);
    let dir = vec3f(-0.6f, 0.8f, 0f);
    let wave = span * vec2f(0.3f, -0.7f);
    let w = ironWeight(wave, -pitch * wave, span, angle);
    let axis = corrugateAxis(dir * (2.7f/4.65f), dir, 0.81f, w);
    samples[id.y * ${count}u + id.x] = 18.83f * 0.81f * dot(axis, dir);
    return;
  }
  var cases = array<vec4f, ${views.length}>(${views.map(row=>'vec4f('+row.join(', ')+')').join(',')});
  let setup = cases[id.y / 8u];
  let x = f32(id.y % 8u) + setup.z - 4f;
  let y = (f32(id.x) + 0.5f) / ${count}f - 0.5f;
  let cosine = inverseSqrt(1f + setup.y * setup.y);
  let down = cosine * setup.y * (273f / setup.x);
  samples[id.y * ${count}u + id.x] = 8f * panProjection(vec2f(x,y) / 8f,
      vec2f(0.01f, setup.w), down, cosine);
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
const args={source,count,rows:panRows+3+ironRows*5}
const result=globalThis.navigator?.gpu?await run(args):
  await (await import('./webgpu-probe.mjs')).probe('',run,args)

// Directly intersect a ray with each of the two linear segments.
// Use 64 subpixel rays as an independent check of the analytic filter.
let error=0,peak=0
for(const [i,[pitch,angle,x,span]] of views.entries()){
  const extra=span>.62?0:Math.min(.245,14.5*angle/pitch)
  const offset=extra*(.5-((x===.145?9.5:0)-1.292)/14.5)
  const edge=.047+extra
  for(let k=0;k<8;k++){
    const row=result.slice((8*i+k)*count,(8*i+k+1)*count)
    for(const [j,value] of row.entries()){
      let delta=0
      for(let t=0;t<64;t++){
        const at=(j+.5)/count-.5+seats[(k+4)%8]+offset+((t+.5)/64-.5)*span
        const f=at-Math.floor(at)
        const contact=f<edge?f*.047/edge:1-(1-f)*.953/(1-edge)
        delta+=contact-f+offset
      }
      error=Math.max(error,pitch*Math.abs(value-delta/64))
      const rate=1+count*(row[(j+1)%count]-value)
      assert(rate>0&&rate<1.5,'A tile turned inside out or jumped across the lap')
      peak=Math.max(peak,rate)
    }
  }
}
assert(error<.04,'Projected overlap drifted')
const base=18.83*.81*2.7/4.65
for(let i=0;i<3;i++){
  const depth=result.slice((panRows+i)*count,(panRows+i+1)*count)
  assert(Math.abs(depth[0]-17.5)<.001)
  assert(Math.abs(depth.at(-1)-base)<.001)
  for(let j=1;j<count;j++){
    const d=depth[j-1]-depth[j]
    assert(d>=-.0001&&d<.25,'Abrupt or reversed fade on iron roof')
  }
}
console.log({rays:panRows*count,worstMm:error,maxStretch:peak,ironSamples:count*3,
  crestMm:result[panRows*count],fadedMm:result[(panRows+3)*count-1]})

// Check the actual WebGPU ray solver in metres. Independently bisect
// the sightline against the two harmonics of the scanned cross-section.
// Then march through one full repeat toward the source of the light.
const pitch=4.65/61,tau=2*Math.PI
const profile=x=>.009038*Math.cos(tau*x)-.000288*Math.cos(3*tau*x)
const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t))
let drift=0,cross=0,peakScale=0,sunError=0,blocked=0,open=0
const strips=ironStrips(count)
let energyError=0,viewError=0,bounceError=0,bounceTotal=0
for(let j=0;j<ironRows;j++){
  const angle=-1.3+2.6*j/(ironRows-1),weight=1-smooth((Math.abs(angle)-.7)/.55)
  const altitude=.012+.86*Math.floor(j/2)/(ironRows/2-1)
  const first=(panRows+3+5*j)*count
  const sunTilt=Math.PI/2*Math.floor(j/2)/(ironRows/2-1)
  const sunUp=Math.cos(sunTilt),east=(j%2===0?-1:1)*Math.sin(sunTilt)
  const {received,covered,bounce}=strips(east,sunUp)
  energyError=Math.max(energyError,Math.abs(sunUp-received))
  const sign=j%2===0?1:-1
  for(let i=0;i<count;i++){
    const pos=(i+.5)/count
    let l=-.12,r=.12
    for(let k=0;k<38;k++){
      const mid=.5*(l+r)
      if(pitch*mid<angle*weight*profile(pos+mid))l=mid
      else r=mid
    }
    const off=.5*(l+r)
    const dx=result[first+i],dy=result[first+count+i]
    cross=Math.max(cross,1000*Math.abs(dx-off*pitch))
    drift=Math.max(drift,1000*Math.abs(dy-3.5*weight*profile(pos+off)))
    const scale=1+(result[first+(i+1)%count]-dx)*count/pitch
    assert(scale>.603&&scale<2.6,'Reversed or discontinuous corrugation')
    peakScale=Math.max(peakScale,scale)
    const fraction=result[first+3*count+i],second=result[first+4*count+i]
    assert(fraction>=0&&fraction<.2&&second>=0&&second<=fraction+.005)
    const loss=Math.abs(second-bounce[i])
    viewError=Math.max(viewError,Math.abs(fraction-covered[i]))
    bounceError=Math.max(bounceError,loss)
    bounceTotal+=loss
    let above=0
    for(let k=1;k<=2048;k++){
      const t=k/2048
      above=Math.max(above,profile(pos+sign*t)-profile(pos)-altitude*t*pitch)
    }
    const value=result[first+2*count+i]
    const expected=1-smooth(above/(2*(.00021+.025*.01)))
    sunError=Math.max(sunError,Math.abs(value-expected))
    if(expected===0)blocked++
    if(expected===1)open++
  }
}
console.log({sections:ironRows*count,worstCrossMm:cross,worstAlongMm:drift,peakScale,blocked,open,sunError})
const bounceMean=bounceTotal/(ironRows*count)
console.log({energyError,viewError,bounceError,bounceMean})
assert(energyError<.004&&viewError<.005)
assert(bounceMean<.004&&bounceError<.022)
assert(cross<.030&&drift<.071,'Cross-section disagrees with ray intersection')
assert(sunError<.002&&blocked>400&&open>1200,'Metal self-shadow disagrees with ray march')
