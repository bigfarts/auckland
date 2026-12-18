import * as T from '../../vendor/three/three.module.js'
import {FullScreenQuad} from '../../vendor/three/Pass.js'
import {nearPolishedStation} from './station-reflect.js'
import {nearAirportFloor} from './airport-reflect.js'
import {nearWharfFloor} from './ferry-volumes.js'
import {nearGlennFloor} from './university-glenn-plan.js'

// Retain a single full-frame irradiance/depth pyramid. Besides filtering
// rough reflections this lets every offline film tile see the same light
// sources, including those outside that tile's guard band.
export function rainCache(view,quality){
  const {renderer,weather}=view
  const uniforms={rainImage:{value:null},rainExtent:{value:new T.Vector2()},
    rainProbe:{value:null},rainMip:{value:0},stationGloss:{value:false}}
  const shader=new T.ShaderMaterial({
    wgslProgram:'rain/cache',
    uniforms:{source:view.uniforms.frame,zMap:view.uniforms.depth,clip:view.uniforms.clip,
      sceneGrade:weather.sceneGrade,lampField:view.uniforms.lampField??{value:null},
      lampPower:view.uniforms.lampPower??{value:0}},
    depthWrite:false,depthTest:false
  })
  const quad=new FullScreenQuad(shader)
  const buffer=new T.WebGLRenderTarget(1,1,{
    type:view.info.hdr?T.HalfFloatType:T.UnsignedByteType,
    depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  })
  function capture(film){
    if(film)return
    const {x,y,z}=view.camera.position
    const polished=!!view.region&&(nearPolishedStation(x,y,z)||nearAirportFloor(x,y,z,view.region.toRegion)||
      nearWharfFloor(x,y,z,view.region.toRegion)||nearGlennFloor(x,y,z,view.region.toRegion))
    uniforms.stationGloss.value=polished
    if(!polished&&(weather.weatherMode.value<.5||weather.wetness.value<=.001))return
    const old=renderer.getRenderTarget()
    if(!old)return
    const source=view.scene.environment
    const probe=source?.isCubeTexture?source:null
    uniforms.rainProbe.value=probe
    uniforms.rainMip.value=probe?Math.log2(probe.image?.[0]?.width||256):0
    const scale=Math.min(1,[690,1296,1920][quality]/Math.max(old.width,old.height))
    const w=Math.max(1,Math.round(old.width*scale)),h=Math.max(1,Math.round(old.height*scale))
    buffer.setSize(w,h)
    try{
      renderer.setRenderTarget(buffer)
      quad.render(renderer)
    }finally{renderer.setRenderTarget(old)}
    uniforms.rainImage.value=buffer.texture
    uniforms.rainExtent.value.set(w,h)
  }
  return {uniforms,capture}
}
