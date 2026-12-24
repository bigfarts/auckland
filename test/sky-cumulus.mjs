// Isolate the low cloud lighting on WebGPU. Compare an exposed cap,
// a flat sample and a recess at the same depth and sky visibility.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {reflectStage} from '../src/webgpu/layout.js'
import {skyClouds} from '../src/wgsl/sky-clouds.wgsl.js'

const {fragment}=skyClouds()
const {block,textures}=reflectStage(fragment,false)
const dome=textures.find(t=>t.name==='skyMultiple')
const code=fragment+/* wgsl */`
@group(0) @binding(2) var<storage, read_write> samples: array<vec4f>;

@compute @workgroup_size(16)
fn profile(@builtin(global_invocation_id) id: vec3u) {
  let cosine = 2.0*f32(id.x)/15.0 - 1.0;
  let ray = cosine*scene.sunVector + vec3f(0.0, 0.0, sqrt(max(0.0, 1.0 - cosine*cosine)));
  let visibility = Visibility(0.16 + 0.38*f32(id.y), 0.417, 0.35*(f32(id.z) - 1.0));
  let rgb = layerLight(2.1, 0.54, ray, vec3f(0.81, 0.72, 0.63), 0.4, visibility);
  samples[(id.y*16u + id.x)*3u + id.z] = vec4f(rgb, 1.0);
}`
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage()
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,">'}))
  await page.goto('https://probe.test/')
  const profiles=await page.evaluate(async({code,block,dome})=>{
    const adapter=await navigator.gpu.requestAdapter()
    const device=await adapter.requestDevice()
    try{
      device.pushErrorScope('validation')
      const module=device.createShaderModule({code})
      const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'profile'}})
      const data=new Float32Array(block.byteLength/4)
      const offsets=Object.fromEntries(block.fields.map(f=>[f.name,f.offset/4]))
      const size=16*8*3*16
      const u=GPUBufferUsage
      const weather=device.createBuffer({size:block.byteLength,usage:u.UNIFORM|u.COPY_DST})
      const output=device.createBuffer({size,usage:u.STORAGE|u.COPY_SRC})
      const staging=device.createBuffer({size,usage:u.MAP_READ|u.COPY_DST})
      const sky=device.createTexture({size:[1,1],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
      device.queue.writeTexture({texture:sky},new Uint8Array([3,5,8,255]),{},[1,1])
      const uniforms=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
        {binding:block.binding,resource:{buffer:weather}},{binding:2,resource:{buffer:output}}]})
      const light=device.createBindGroup({layout:pipeline.getBindGroupLayout(1),entries:[
        {binding:dome.binding,resource:sky.createView()},{binding:dome.sampler,resource:device.createSampler()}]})
      const results=[]
      for(const [cover,sunY] of [[.426,.56],[.426,.024],[.978,.56]]){
        data[offsets.cloudCover]=cover
        data[offsets.solarScale]=1
        data.set([Math.sqrt(1-sunY**2),sunY,0],offsets.sunVector)
        device.queue.writeBuffer(weather,0,data)
        const encoder=device.createCommandEncoder(),pass=encoder.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0,uniforms)
        pass.setBindGroup(1,light)
        pass.dispatchWorkgroups(1,8,3)
        pass.end()
        encoder.copyBufferToBuffer(output,0,staging,0,size)
        device.queue.submit([encoder.finish()])
        await staging.mapAsync(GPUMapMode.READ)
        results.push(Array.from(new Float32Array(staging.getMappedRange())))
        staging.unmap()
      }
      const error=await device.popErrorScope()
      if(error)throw Error(error.message)
      return results
    }finally{device.destroy()}
  },{code,block,dome})
  for(const [mode,p] of profiles.entries()){
    assert.ok(p.every(x=>Number.isFinite(x)&&x>0))
    for(let i=0;i<p.length;i+=12)for(let k=i;k<i+3;k++){
      if(mode===0)assert.ok(p[k]<p[k+4]&&p[k+4]<p[k+8],'Expected brighter exposed cap')
      else assert.ok(p[k]===p[k+4]&&p[k]===p[k+8],'Daytime relief leaked into dawn or overcast')
    }
  }
  console.log('Cumulus response verified at 16 angles and 8 depths in daylight, dawn and overcast')
}finally{await browser.close()}
