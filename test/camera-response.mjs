// Exercise the production WGSL curve from deep shade to intense reflections.
// Gain storage and the two colour outputs are rounded independently.
import assert from 'node:assert/strict'
import {probe} from './webgpu-probe.mjs'

const width=449
const frames=await probe('cameraRamp',async({code,width})=>{
  const {onDevice,target}=await import('./webgpu-target.mjs')
  return onDevice(async device=>{
    const draw=target(device,code.cameraRamp,width,3,{})
    const frames=[]
    for(const twilightResponse of [0,0.5,1])frames.push([...await draw({twilightResponse})])
    return frames
  })
},{width})

for(const [index,data] of frames.entries()){
  const stride=width*4
  for(let x=0;x<width;x++){
    const i=x*4
    const [r,g,b,stops]=data.slice(i,i+4)
    if(!index)assert(r===g&&g===b,'a neutral scene stays neutral in daylight')
    const j=i+stride
    const white=data[j]*4/255
    const base=data[j+3]/255
    const decoded=(base+1/64)*2**(stops*2/255)-1/64
    assert(Math.abs(white-decoded)<.029,'gain map reconstructs the extended display signal')
    if(x>0)for(const offset of [0,1,2,stride,stride+1,stride+2]){
      assert(data[i+offset]>=data[i+offset-4],'no reversals on the way to white')
    }
    if(x<=10*16)assert.equal(stops,0,'no expansion in shade')
  }
  const diffuse=12*16*4
  assert(data[0]<3&&data[diffuse]>190&&data[diffuse]<242)
  assert(data[diffuse+2*16*4]<253,'two stops over diffuse white retain detail')
  assert(data[2*stride-4]>=248,'the extended shoulder approaches four times white')
  const [texture,edge,flat]=data.slice(2*stride)
  assert(texture>72&&edge<texture&&flat===0,'selectively sharpen low contrast texture')
}
console.log('Camera response passed 449 exposures at three daylight and twilight settings')
