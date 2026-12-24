// npm's Playwright dependency and installed Chrome with WebGPU. An
// opaque vertical edge should soften with blocker height, not camera depth.
import assert from 'node:assert/strict'
import {probe} from './webgpu-probe.mjs'

const results=await probe('penumbra',async({code})=>{
  const {onDevice,target}=await import(new URL('./webgpu-target.mjs',location.href).href)
  return onDevice(async device=>{
    const width=512
    const map=device.createTexture({size:[128,128],format:'depth16unorm',
      usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
    const draw=target(device,code.penumbra,width,1,{directionalShadowMapTexture:map})
    const depths=new Uint16Array(128*128)
    for(let i=0;i<depths.length;i++)depths[i]=65535
    async function edge(height,range,quality=true){
      for(let y=0;y<128;y++)depths.fill(Math.round((.75-height/range)*65535),y*128,y*128+64)
      device.queue.writeTexture({texture:map,aspect:'depth-only'},depths,{bytesPerRow:256},[128,128])
      const row=new Float32Array(width)
      const samples=32
      for(let i=0;i<samples;i++){
        const rgba=await draw({solarDisc:[quality?.00465305*4096/(128*62):0,range,i*2.39996323]})
        for(let x=0;x<width;x++)row[x]+=rgba[4*x]/(255*samples)
      }
      return {width:row.filter(x=>x>.1&&x<.9).length,energy:row.reduce((sum,x)=>sum+x,0),
        left:row[0],right:row[width-1],mid:row[width/2]}
    }
    const a=[]
    for(const h of [0,.08,3,7,15,28])a.push(await edge(h,464))
    a.push(await edge(15,194),await edge(15,464,false))
    return a
  })
})
console.table(results)
const [level,contact,porch,roof,tree,tower,short,compact]=results
assert.equal(level.energy,512)
for(const s of results.slice(1)){
  assert.equal(s.left,0)
  assert.equal(s.right,1)
  assert.ok(Math.abs(s.energy-256)<2.0)
}
assert.ok(contact.width<=6&&compact.width<=10)
assert.ok(porch.width<=roof.width&&roof.width<tree.width&&tree.width<tower.width)
assert.ok(Math.abs(short.width-tree.width)<=2)
