// Exercise the live aerial response without a network dependency.
import assert from 'node:assert/strict'
import {probe} from './webgpu-probe.mjs'

const result=await probe('groundImprint',async({code})=>{
  const {onDevice,target}=await import(new URL('./webgpu-target.mjs',location.href).href)
  return onDevice(async device=>{
    const n=64
    const map=device.createTexture({size:[n,n],format:'rgba8unorm',mipLevelCount:6,
      usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
    const draw=target(device,code.groundImprint,n,n,{flightPhoto:map})
    const slab=[72,74,70],turf=[43,65,16],paint=[129,48,32]
    async function sample(lawn,chip,bed,override={}){
      for(let mipLevel=0;mipLevel<6;mipLevel++){
        const size=n>>mipLevel,pixels=new Uint8Array(4*size*size)
        let colour=mipLevel?bed:chip
        if(colour.length===3)colour=[...colour,255]
        for(let i=0;i<pixels.length;i+=4)pixels.set(colour,i)
        device.queue.writeTexture({texture:map,mipLevel},pixels,{bytesPerRow:size*4},[size,size])
      }
      const rgba=await draw({flightArea:[0,0,1/(n*.075),1/(n*.075)],turfCalendar:42,
        lawn,amount:1,pitch:.033,...override})
      const centre=4*32*(n+1)
      return Array.from(rgba.slice(centre,centre+3))
    }
    const bright=[55,75,23],dark=[40,57,13]
    const controls=[]
    for(const [lawn,chip,bed] of [[1,turf,turf],[0,slab,slab],[1,slab,slab],[1,paint,turf],
      [1,[2,4,1],turf],[0,[255,252,248],slab],[0,paint,slab],[0,turf,turf],
      [1,[...bright,0],turf],[1,bright,[...turf,0]],[0,[54,53,54],paint]]){
      controls.push(await sample(lawn,chip,bed))
    }
    for(const options of [{amount:0},{pitch:.4},{flightArea:[0,0,0,0]},{flightArea:[10,10,1,1]}])
      controls.push(await sample(1,bright,turf,options))
    return {controls,dark:await sample(1,dark,turf),lit:await sample(1,bright,turf),
      path:await sample(0,[85,87,83],slab),wear:await sample(0,[57,60,56],slab),
      dry:await sample(1,[58,63,24],turf),winter:await sample(1,[58,63,24],turf,{turfCalendar:216})}
  })
})
const {controls,dark,lit,path,wear,dry,winter}=result
for(const c of controls)assert(c.every(x=>Math.abs(x-127.5)<1),'expected no imprint on '+c)
assert(lit[1]>132&&dark[1]<122)
assert(path.every(x=>x>135)&&wear.every(x=>x<121))
assert(dry[0]-dry[1]>winter[0]-winter[1])
console.log({unchanged:controls.length,dark,lit,path,wear,dry,winter})
