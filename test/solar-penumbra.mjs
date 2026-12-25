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
    async function edge(height,range,quality=true,near=0,slope=0){
      const dz=slope*128*62/(4096*range)
      for(let y=0;y<128;y++){
        const level=.75+((y+.5)/128-.5)*dz
        depths.fill(Math.round((level-height/range)*65535),y*128,y*128+64)
        depths.fill(near||slope?Math.round((level-near/range)*65535):65535,y*128+64,(y+1)*128)
      }
      device.queue.writeTexture({texture:map,aspect:'depth-only'},depths,{bytesPerRow:256},[128,128])
      const row=new Float32Array(width)
      const samples=32
      for(let i=0;i<samples;i++){
        const rgba=await draw({solarDisc:[quality?.00465305*4096/(128*62):0,range,i*2.39996323,dz]})
        for(let x=0;x<width;x++)row[x]+=rgba[4*x]/(255*samples)
      }
      return {width:row.filter(x=>x>.1&&x<.9).length,energy:row.reduce((sum,x)=>sum+x,0),
        peak:Math.max(...row),left:row[0],right:row[width-1],mid:row[width/2]}
    }
    const a=[]
    for(const h of [0,.08,3,7,15,28])a.push(await edge(h,464))
    a.push(await edge(15,194),await edge(15,464,false))
    // A tree behind a shorter porch. Neither side sees the sun.
    const overlap=[]
    for(const near of [.065,.19,.65,1.35])for(const range of [194,464])overlap.push(await edge(9.5,range,true,near))
    // Sloping sunlit wall directly behind the blocker. Moving the
    // penumbra along a constant reference depth casts false stripes.
    const slopes=[]
    for(const grade of [-.85,.85])for(const range of [194,464]){
      slopes.push(await edge(15,range,true,0,grade))
      overlap.push(await edge(9.5,range,true,.16,grade))
    }
    return {a,overlap,slopes}
  })
})
console.table(results.a)
console.table(results.overlap)
console.table(results.slopes)
const [level,contact,porch,roof,tree,tower,short,compact]=results.a
assert.equal(level.energy,512)
for(const s of results.a.slice(1)){
  assert.equal(s.left,0)
  assert.equal(s.right,1)
  assert.ok(Math.abs(s.energy-256)<2.0)
}
assert.ok(contact.width<=6&&compact.width<=10)
assert.ok(porch.width<=roof.width&&roof.width<tree.width&&tree.width<tower.width)
assert.ok(Math.abs(short.width-tree.width)<=2)
for(const s of results.slopes){
  assert.equal(s.right,1)
  assert.ok(Math.abs(s.energy-tree.energy)<2)
  assert.ok(Math.abs(s.width-tree.width)<=2)
}
for(const s of results.overlap)assert.ok(s.peak<.006,'daylight between overlapping casters')
