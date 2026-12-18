import * as T from '../vendor/three/three.module.js'
import {FullScreenQuad} from '../vendor/three/Pass.js'

// Encode gains up to two stops on both 8-bit and half-float hardware.
export const exposureRange=4

// A small logarithmic spot meter. Both reduction and exposure history stay
// on the GPU. The sky gets less weight than the surfaces someone is walking on.
function stage(wgslProgram,uniforms){
  return new FullScreenQuad(new T.ShaderMaterial({wgslProgram,uniforms,depthTest:false,depthWrite:false}))
}
export function exposureMeter(renderer,frame,output,weather={},gpu){
  // A sequence of hardware mip reductions loses low-light precision
  // in 8 bits, especially as a thin edge passes through the meter.
  const type=frame.texture.type
  // Every multiple of 1/2048 from 0 to 1 is exact in binary16.
  const levels=type===T.UnsignedByteType?255:2048
  const meter=new T.WebGLRenderTarget(64,32,{type,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const read=stage('exposure/read',{
    radiance:{value:frame.texture},zmap:{value:frame.depthTexture},
    sceneGrade:weather.sceneGrade??{value:new T.Vector3(1,1,1)},
    nightLevel:weather.nightLevel??{value:0}
  })
  const ev=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false}))
  const u={
    older:{value:null},meter:{value:meter.texture},
    amount:{value:1},inverseLimit:{value:0}
  }
  const adapt=stage(levels===255?'exposure/adaptByte':'exposure/adaptHalf',u)
  let current=0,cutPending=true,revision=0
  const prev=new T.Vector3()
  function cut(){cutPending=true}
  function measure(camera,dt,sample){
    renderer.setRenderTarget(meter)
    read.render(renderer)
    // Normal flight can cover 10.32 m per frame with lift and boost.
    // Keep a distance fallback for skipped train and ferry journeys.
    const instant=cutPending||camera.position.distanceToSquared(prev)>144
    cutPending=false
    prev.copy(camera.position)
    u.older.value=ev[current].texture
    // Ease into the quicker settling passes when walking stops. Allow
    // immediate jumps between distant views and during the initial load.
    const seconds=Math.max(dt,.008)
    const rate=sample===0?3.9:sample===1?11.2:sample===2?14.9:17
    const limit=sample===0?Math.min(.123,1.35*seconds):
      Math.min(sample===1?.132:.148,.056+4.1*seconds)
    u.amount.value=instant?1:1-Math.exp(-seconds*rate)
    u.inverseLimit.value=instant?0:1/limit
    current=1-current
    renderer.setRenderTarget(ev[current])
    adapt.render(renderer)
    output.value=ev[current].texture
    revision++
  }
  // Leave normal adaptation entirely on the GPU. Diagnostic consumers
  // can poll the latest completed sample or await this frame explicitly.
  let latest={exposure:null,average:null},published=-1,pending
  async function sample(){
    const id=revision
    const half=type===T.HalfFloatType
    const data=half?new Uint16Array(4):new Uint8Array(4)
    await gpu.read(ev[current],0,0,1,1,data)
    const value=i=>half?T.DataUtils.fromHalfFloat(data[i]):data[i]/255
    const result={exposure:value(0)*exposureRange,average:value(1)}
    if(id>=published){latest=result;published=id}
    return result
  }
  function diagnostics(fresh=false){
    if(fresh)return sample()
    if(!pending&&published!==revision){
      pending=sample().catch(()=>{}).finally(()=>{pending=null})
    }
    return latest
  }
  return {measure,diagnostics,cut}
}
