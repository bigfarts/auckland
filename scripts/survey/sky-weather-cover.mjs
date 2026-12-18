// URL=http://127.0.0.1:5196/ node scripts/survey/sky-weather-cover.mjs
// Sample the shipped WGSL over a 96 km square. Invert each response at
// the knots in sky-weather-strata.js. --verify uses different winds,
// thermal phases, base heights and elevations on smaller Auckland tiles.
import {chromium} from 'playwright-core'
import {areaKnots,solarKnots} from '../../src/auckland/sky-weather-strata.js'

const base=new URL(process.env.URL||'http://127.0.0.1:5196/')
const verify=process.argv.includes('--verify')
const training=[[0,0,0,720],[0,0,0,1380],[0,0,0,2220],
  [5128,-3181,512,846],[-9317,7221,1389,1298],[17839,-6804,2410,1650]]
const unseen=[[6421,-19544,1900,560],[-1349,4321,2601,1100],[-15937,-24841,3302,1780]]
const angles=verify?[4,12,20,41,79]:solarKnots
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage()
  const sample=new URL('sky-cover-study',base).href
  await page.route(sample,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8>'}))
  await page.goto(sample,{timeout:90000})
  const curves=await page.evaluate(sampleClouds,{sites:verify?unseen:training,angles,verify})
  for(const [name,angle,values] of curves){
    if(verify){
      const errors=values.map((value,i)=>Math.abs(value-(i+1)/20))
      const mae=100*errors.reduce((a,b)=>a+b)/errors.length
      console.log(name,angle,'mean absolute error in percentage points',mae.toFixed(2))
    }else{
      const response=[0,...values,1]
      const curve=areaKnots.map(p=>{
        if(p===0||p===1)return p
        const hi=response.findIndex(v=>v>=p),lo=hi-1
        return +((lo+(p-response[lo])/(response[hi]-response[lo]))/20).toFixed(3)
      })
      console.log(name,angle,JSON.stringify(curve))
    }
  }
}finally{
  await browser.close()
}

// Playwright evaluates this function in the served page. Use the same
// column, texture mip chains and uniform layout as the moving shadow box.
async function sampleClouds({sites,angles,verify}){
  const {Vector4,TextureLoader}=await import('./vendor/three/three.module.js')
  const {weatherNoise}=await import('./src/auckland/sky-weather-noise.js')
  const {projectLayers}=await import('./src/auckland/sky-weather-strata.js')
  const {skyShadow}=await import('./src/wgsl/sky.wgsl.js')
  const {reflectStage}=await import('./src/webgpu/layout.js')
  const {blits}=await import('./src/webgpu/webgpu-textures.js')

  const adapter=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'})
  if(!adapter)throw Error('WebGPU is required for the cloud cover survey')
  const device=await adapter.requestDevice()
  try{
    device.pushErrorScope('validation')
    const {vertex,fragment}=skyShadow({SHADOW_STEPS:12})
    const {block,textures}=reflectStage(fragment,false)
    const offset=Object.fromEntries(block.fields.map(f=>[f.name,f.offset/4]))
    // Solar elevation controls mixing. The measurement ray itself points
    // straight up irrespective of the sun. Keep the original texel centres
    // and 8-bit attenuation thresholds for the inverse response.
    const widthKm=verify?24.576:96
    const coverage=fragment+/* wgsl */ `
      @fragment
      fn coverage(@location(0) coord: vec2f) -> @location(0) vec4f {
        let xz = (coord - vec2f(0.5))*f32(${widthKm});
        let opacity = obscuredSky(xz, vec3f(0.0, 1.0, 0.0));
        return vec4f(vec3f(opacity), 1.0);
      }`
    const n=384,format='rgba8unorm',bytesPerRow=4*n,bytesPerSite=n*bytesPerRow
    const pipeline=await device.createRenderPipelineAsync({
      label:'Vertical cloud cover',layout:'auto',
      vertex:{module:device.createShaderModule({code:vertex}),entryPoint:'main',
        buffers:[{arrayStride:20,attributes:[
          {shaderLocation:0,offset:0,format:'float32x3'},
          {shaderLocation:2,offset:12,format:'float32x2'}
        ]}]},
      fragment:{module:device.createShaderModule({code:coverage}),entryPoint:'coverage',targets:[{format}]}
    })
    const vertices=new Float32Array([-1,3,0,0,2, -1,-1,0,0,0, 3,-1,0,2,0])
    const triangle=device.createBuffer({size:vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST})
    device.queue.writeBuffer(triangle,0,vertices)
    const target=device.createTexture({size:[n,n],format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})
    const view=target.createView()
    const readback=device.createBuffer({size:sites.length*bytesPerSite,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})

    const mipmaps=blits(device),loader=new TextureLoader()
    async function survey({name,binding,sampler}){
      const volume=name==='weatherVolume'
      const source=volume?weatherNoise().image:(await loader.loadAsync('./assets/atmosphere/'+name+'.webp')).image
      const {width,height,depth=1}=source
      const size=[width,height,depth],dimension=volume?'3d':'2d'
      const format=volume?'rgba8unorm':'r8unorm'
      const mipLevelCount=1+Math.floor(Math.log2(Math.max(...size)))
      const usage=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|
        (volume?GPUTextureUsage.STORAGE_BINDING:GPUTextureUsage.RENDER_ATTACHMENT)
      const texture=device.createTexture({label:name,size,format,dimension,mipLevelCount,usage})
      if(volume){
        device.queue.writeTexture({texture},source.data,{bytesPerRow:4*width,rowsPerImage:height},size)
      }else{
        device.queue.copyExternalImageToTexture({source},{texture},size)
      }
      mipmaps.run({texture,format,width,height,layers:depth,mipLevelCount,dimension,compute:volume})
      const filter=device.createSampler({minFilter:'linear',magFilter:'linear',mipmapFilter:'linear',
        addressModeU:'repeat',addressModeV:name==='cirrus'?'clamp-to-edge':'repeat',addressModeW:'repeat'})
      return [{binding,resource:texture.createView()},{binding:sampler,resource:filter}]
    }
    const entries=(await Promise.all(textures.map(survey))).flat()
    const maps=device.createBindGroup({layout:pipeline.getBindGroupLayout(1),entries})

    // Each site has a distinct uniform block, so a whole area sample can
    // be read back at once. Leave the epoch field and ice rotation zero
    // to keep the reference climate origin and orientation.
    const columns=sites.map(([x,z,time,base])=>{
      const data=new Float32Array(block.byteLength/4)
      data[offset.stratusTable]=data[offset.fibreTable]=1
      data.set([x,z],offset.windOffset)
      data[offset.weatherTime]=time
      data[offset.cloudBase]=base
      const buffer=device.createBuffer({size:block.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
      const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:block.binding,resource:{buffer}}]})
      return {data,buffer,group}
    })
    const setupError=await device.popErrorScope()
    if(setupError)throw Error(setupError.message)
    const inputs=new Vector4(),layers=new Vector4(),curves=[]
    const studies=angles.map(h=>['low',h]).concat([['mid',51],['high',51]])
    for(const [layer,angle] of studies){
      device.pushErrorScope('validation')
      const series=[]
      const elev=angle*Math.PI/180
      const sun=[0,Math.sin(elev),Math.cos(elev)]
      // A visible low/middle column attenuates at least 10% of the beam.
      // The thinner high ice is detectable at a lower optical depth.
      const threshold=layer==='high'?8:26
      for(let i=1;i<20;i++){
        const p=i/20
        inputs.set(layer==='low'?p:0,layer==='mid'?p:0,layer==='high'?p:0,1)
        if(verify)projectLayers(inputs,sun[1],layers)
        else layers.copy(inputs)
        const encoder=device.createCommandEncoder()
        for(const [j,{data,buffer,group}] of columns.entries()){
          data.set(sun,offset.sunVector)
          layers.toArray(data,offset.cloudLayers)
          data[offset.cloudCover]=layers.x
          device.queue.writeBuffer(buffer,0,data)
          const pass=encoder.beginRenderPass({colorAttachments:[{view,loadOp:'clear',storeOp:'store'}]})
          pass.setPipeline(pipeline)
          pass.setVertexBuffer(0,triangle)
          pass.setBindGroup(0,group)
          pass.setBindGroup(1,maps)
          pass.draw(3)
          pass.end()
          encoder.copyTextureToBuffer({texture:target},{buffer:readback,offset:j*bytesPerSite,bytesPerRow},[n,n])
        }
        device.queue.submit([encoder.finish()])
        await readback.mapAsync(GPUMapMode.READ)
        const pixels=new Uint8Array(readback.getMappedRange())
        let area=0
        for(let j=0;j<pixels.length;j+=4)area+=pixels[j]>=threshold
        readback.unmap()
        series.push(Math.round(1000*area/(sites.length*n*n))/1000)
      }
      const error=await device.popErrorScope()
      if(error)throw Error(error.message)
      if(series.at(-1)<.7)throw Error('Missing cloud coverage for '+layer)
      curves.push([layer,angle,series])
    }
    return curves
  }finally{
    device.destroy()
  }
}
