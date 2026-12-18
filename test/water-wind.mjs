// Check the actual water shader and periodic atlas in isolation. No
// network, city data, real-time clocks or camera presets are needed.
import assert from 'node:assert/strict'
import {computeWaves,n,frames} from '../src/auckland/wave-spectrum.js'
import {probe} from './webgpu-probe.mjs'

const metrics=await probe('water',async({code,atlas,n,frames})=>{
  const {onDevice,target}=await import(new URL('./webgpu-target.mjs',location.href).href)
  return onDevice(async device=>{
    const mipLevelCount=Math.log2(n)+1
    const spectrum=device.createTexture({format:'rgba8unorm',size:[n,n,frames],mipLevelCount,
      usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
    // A 2x2 box filter per slice matches the atlas' power-of-two mip chain.
    let bytes=Uint8Array.from(atob(atlas),c=>c.charCodeAt(0))
    for(let mipLevel=0,size=n;size>=1;mipLevel++,size>>=1){
      device.queue.writeTexture({texture:spectrum,mipLevel},bytes,
        {bytesPerRow:size*4,rowsPerImage:size},[size,size,frames])
      if(size===1)break
      const next=new Uint8Array(bytes.length>>2)
      const stride=size*4
      let j=0
      for(let y=0;y<size*frames;y+=2)for(let x=0;x<size;x+=2)for(let c=0;c<4;c++){
        const i=y*stride+x*4+c
        next[j++]=Math.round((bytes[i]+bytes[i+4]+bytes[i+stride]+bytes[i+stride+4])*.25)
      }
      bytes=next
    }
    const draw=target(device,code.water,n,n,{spectrum})
    const sample=(x,z,time)=>draw({isChoppy:true,weatherMode:1,windVector:[x,z],time})
    const calm=await sample(0,0,1.4),barely=await sample(.02,-.019,1.4)
    const later=await sample(0,0,2.1),wind=await sample(5,2,1.4)
    let height=0,drift=0,difference=0,rough=0,slope=0
    for(let i=2;i<calm.length;i+=4){
      height+=(calm[i]-127.5)**2
      drift+=(calm[i]-later[i])**2
      difference+=(calm[i]-barely[i])**2
      rough+=(wind[i]-127.5)**2
      slope+=(calm[i-1]-127.5)**2+(calm[i-2]-127.5)**2
    }
    const rms=value=>Math.sqrt(value/(n*n))/765
    return {height:rms(height),drift:rms(drift),difference:rms(difference),rough:rms(rough),slope:rms(slope)*3}
  })
},{atlas:Buffer.from(computeWaves()).toString('base64'),n,frames})
console.log('Wave heights (m) and slope',metrics)
assert(metrics.height>.008&&metrics.height<.03,'Small incoming swell at zero wind')
assert(metrics.drift>.007,'Calm swell still advances')
assert(metrics.difference<.001,'Tiny gusts do not turn the wave field on and off')
assert(metrics.slope>.036&&metrics.slope<.295,'Calm slopes remain resolved')
assert(metrics.rough>metrics.height*1.4,'Waves build with the wind')
