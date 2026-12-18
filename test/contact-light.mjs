// Render a calibrated step in front of a wall without loading any survey
// pages. Verify the actual post-process shader on an inclined plane and a
// 45 mm obstruction under the same camera-depth precision as the walk.
import assert from 'node:assert/strict'
import {probe} from './webgpu-probe.mjs'

const results=await probe('contact',async({code})=>{
  const {onDevice,target}=await import(new URL('./webgpu-target.mjs',location.href).href)
  return onDevice(async device=>{
    const w=512,h=128
    const z=new Float32Array(w*h)
    const usage=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST
    const depth=device.createTexture({size:[w,h],format:'r32float',usage})
    const frame=device.createTexture({size:[w,h],format:'rgba8unorm',usage})
    const canopy=device.createTexture({size:[1,1],format:'depth16unorm',usage})
    const colours=new Uint8Array(w*h*4)
    for(let i=0;i<w*h;i++)colours.set(i%w<w*.5?[244,24,4,255]:[127,127,127,255],i*4)
    device.queue.writeTexture({texture:frame},colours,{bytesPerRow:w*4},[w,h])
    device.queue.writeTexture({texture:canopy,aspect:'depth-only'},new Uint16Array([65535]),{},[1,1])
    // Screen width at the receiver is 1.536 m. At 3 mm per pixel the
    // 45 degree sun should cast a shadow 15 pixels from the step.
    function geometry(step,slope=0){
      for(let i=0;i<w;i++){
        const k=(i+.5-w*.5)*.0015
        const d=(2-(i<w*.5?step:0))/(1.-slope*k)
        const raw=(19700.-19700.*.072/d)/(19700.-.072)
        for(let y=0;y<h;y++)z[y*w+i]=Math.round(raw*16777215)/16777215
      }
      device.queue.writeTexture({texture:depth},z,{bytesPerRow:w*4},[w,h])
    }
    const result=[]
    for(const samples of [6,12,16]){
      const draw=target(device,code['contact'+samples],w,h,{depth,frame,canopy})
      async function render(travelFrame,towards,power=1){
        const image=await draw({travelFrame,linearOutput:false,
          light:[towards*-.7071068,0,-.7071068],solarFlux:[power,power,power]})
        let darkest=255
        for(const v of image)darkest=Math.min(darkest,v)
        const band=(lo,hi)=>{
          const sum=[0,0,0]
          for(let y=2;y<h-2;y++)for(let x=lo+w*.5;x<hi+w*.5;x++)
            for(let i=0;i<3;i++)sum[i]+=image[(y*w+x)*4+i]
          return sum.map(v=>Math.round(v/((hi-lo)*(h-4))))
        }
        return {darkest,colour:band(2,9),nearEdge:band(10,14),outside:band(16,24)}
      }
      for(const moving of [false,true]){
        geometry(0,1.963)
        const flat=(await render(moving,1)).darkest
        geometry(1.56)
        const remote=(await render(moving,1)).darkest
        geometry(.045)
        const shade=await render(moving,1,0),sun=await render(moving,-1),contact=await render(moving,1)
        result.push({samples,moving,flat,remote,shade:shade.colour,sun:sun.colour,contact:contact.colour,penumbra:sun.nearEdge[1]-contact.nearEdge[1],outer:sun.outside[1]-contact.outside[1]})
      }
    }
    return result
  })
})
console.table(results)
for(const {samples,moving,flat,remote,shade,sun,contact,penumbra,outer} of results){
  assert(flat>=254&&remote>=254,'flat wall or detached foreground darkened')
  assert(sun[1]>shade[1]+10,'sunlit wall treated as indirect light')
  assert(Math.abs(outer)<=2,'light leak on the far side of the step')
  if(samples>6){
    assert(shade[0]>shade[2]+12,'missing red bounce from the step')
    assert(contact[1]<sun[1]-12&&penumbra>8,'missing directional shadow')
    if(moving){
      const still=results.find(q=>q.samples===samples&&!q.moving)
      for(let k=0;k<3;k++)assert(Math.abs(contact[k]-still.contact[k])<=3,'shadow changed while moving')
    }
  }
}
