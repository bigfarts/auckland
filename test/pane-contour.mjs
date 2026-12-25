// node test/pane-contour.mjs
// A sloping HDR silhouette traverses each face of a small street probe.
// Compare the production daylight filter with its original linear sample
// in one draw. Resolve exactly the same six faces at night as a control.
import assert from 'node:assert/strict'
import {DataUtils} from '../vendor/three/three.core.js'
import {paneContour} from '../src/wgsl/surfaces/light-functions.wgsl.js'
import {finishSources} from './wgsl-finish.mjs'

for(const name of ['Auckland domestic casements','Auckland bays and shopfronts']){
  for(const {fragment}of finishSources(name))assert(fragment.includes(paneContour))
}

const source=`
diagnostic(off, derivative_uniformity);
struct Weather { nightLevel: f32 }
var<private> scene: Weather;
@group(0) @binding(0) var reflectedStreetMap: texture_cube<f32>;
@group(0) @binding(1) var reflectedStreetSampler: sampler;
${paneContour}

@vertex
fn vertex(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
    return vec4f(select(-1f, 3f, i == 1u), select(1f, -3f, i == 2u), 0.5f, 1f);
}
@fragment
fn fragment(@builtin(position) p: vec4f) -> @location(0) vec4f {
    let side = floor(p.y / 128f);
    let line = step(256f, p.x);
    let x = (p.x - 128f - 256f * line) / 256f;
    let offset = line * select(144f, -144f, u32(side) % 2u == 0u);
    let y = (64f - p.y + side * 128f + offset) / 256f;
    var rays = array<vec3f, 6>(vec3f(1f, y, -x), vec3f(-1f, y, x), vec3f(x, 1f, -y),
        vec3f(x, -1f, y), vec3f(x, y, 1f), vec3f(-x, y, -1f));
    let q = normalize(rays[u32(side)]);
    let raw = textureSampleLevel(reflectedStreetMap, reflectedStreetSampler, q, 0f);
    scene.nightLevel = 0f;
    let day = paneContour(q, 64f, 0f, raw);
    scene.nightLevel = 1f;
    let night = paneContour(q, 64f, 0f, raw);
    // Unpack 0.0625..2.0625 linear radiance. Alpha held the reciprocal
    // depth of the same edge, with zero disparity on the sky side.
    return vec4f((vec3f(raw.r, day.r, night.r) - 0.0625f) * 0.5f, 1f - day.a * 4f);
}
`

const slopes=[.135,-.193,.247,-.281,.346,-.401]
const colours=Array.from({length:17},(_,i)=>{
  const x=i/16,y=.0625+2*x
  return [y,.75*y,.5*y,.25*(1-x)].map(v=>DataUtils.toHalfFloat(v))
})

async function render({source,slopes,colours}){
  const adapter=await navigator.gpu.requestAdapter()
  const device=await adapter.requestDevice()
  try{
    const cube=device.createTexture({size:[64,64,6],format:'rgba16float',mipLevelCount:3,
      usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
    // Mip averages retain subtexel area along each step.
    for(let mipLevel=0;mipLevel<3;mipLevel++){
      const s=1<<mipLevel,n=64/s,data=new Uint16Array(n*n*24)
      let offset=0
      for(const m of slopes)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        let hits=0
        for(let j=0;j<s;j++)for(let i=0;i<s;i++){
          // A single bright or dark rail, eighteen texels from the edge.
          const d=y*s+j-31.5-m*(x*s+i-31.5)-.17
          const offset=d-Math.sign(m)*18
          if((d>0)!==(offset>-.5&&offset<=.5))hits++
        }
        data.set(colours[16*hits/(s*s)],offset)
        offset+=4
      }
      device.queue.writeTexture({texture:cube,mipLevel},data,{bytesPerRow:8*n,rowsPerImage:n},[n,n,6])
    }
    const sampler=device.createSampler({magFilter:'linear',minFilter:'linear',mipmapFilter:'linear'})
    const module=device.createShaderModule({code:source})
    const format='rgba8unorm',size=[512,768],bytes=size[0]*size[1]*4
    const pipeline=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vertex'},
      fragment:{module,entryPoint:'fragment',targets:[{format}]}})
    const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
      {binding:0,resource:cube.createView({dimension:'cube'})},{binding:1,resource:sampler}
    ]})
    const target=device.createTexture({format,size,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})
    const buffer=device.createBuffer({size:bytes,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    const encoder=device.createCommandEncoder()
    const pass=encoder.beginRenderPass({colorAttachments:[{
      view:target.createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]
    }]})
    pass.setPipeline(pipeline)
    pass.setBindGroup(0,group)
    pass.draw(3)
    pass.end()
    encoder.copyTextureToBuffer({texture:target},{buffer,bytesPerRow:2048},size)
    device.queue.submit([encoder.finish()])
    await buffer.mapAsync(GPUMapMode.READ)
    const image=new Uint8Array(buffer.getMappedRange())
    for(let k=0;k<image.length;k+=4){
      if(image[k]!==image[k+2])throw Error('Night sample changed')
      if(Math.abs(image[k+1]-image[k+3])>2)throw Error('Depth and radiance separated')
    }
    // Locate three crossings per column in source texels.
    function edge(face,x,channel,fraction){
      const at=y=>image[2048*(128*face+y)+x*4+channel]
      const level=255*fraction
      for(let y=1;y<128;y++)if(at(y)>=level&&at(y-1)<level)
        return (y-.5+(level-at(y-1))/(at(y)-at(y-1)))/8
      throw Error('Silhouette missing')
    }
    function rail(face,x,c){
      let peak=0
      for(let y=0;y<128;y++){
        const v=image[2048*(128*face+y)+(256+x)*4+c]
        peak=Math.max(peak,face%2?v:255-v)
      }
      return peak/255
    }
    return slopes.map((_,f)=>[0,1].map(c=>Array.from({length:224},(_,k)=>
      [edge(f,k+16,c,.5),edge(f,k+16,c,.9)-edge(f,k+16,c,.1),rail(f,k+16,c)])))
  }finally{device.destroy()}
}
const args={source,slopes,colours}
const samples=globalThis.navigator?.gpu?await render(args):
  await (await import('./webgpu-probe.mjs')).probe('',render,args)
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
function deviation(index){
  const squared=[],width=[],rail=[]
  for(const [k,pair]of samples.entries()){
    const m=slopes[k],normal=Math.hypot(1,m)
    const offsets=pair[index].map(([y,w,peak],i)=>{
      rail.push(peak)
      width.push(w/normal)
      return (y-i*m/8)/normal
    })
    const centre=mean(offsets)
    squared.push(...offsets.map(y=>(y-centre)**2))
  }
  return {rms:Math.sqrt(mean(squared)),width:mean(width),rail:mean(rail)}
}
const raw=deviation(0),day=deviation(1)
console.log({faces:slopes.length,raw,day})
assert(day.rms<.75*raw.rms,'Repeated steps in reflected roofline')
assert(day.width<1.34*raw.width,'Excessive edge softening')
assert(day.rail>.91*raw.rail,'Narrow reflected rail faded')
