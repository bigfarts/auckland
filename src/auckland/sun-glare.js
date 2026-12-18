import * as T from '../../vendor/three/three.module.js'
import {FullScreenQuad} from '../../vendor/three/Pass.js'

// Measure the visible area of the solar disc, in screen space, once.
// This is shared by every pixel and by all tiles of a still. Sampling
// the depth buffer at the light also lets leaves and cables mask glare.
export function solarAperture(renderer,uniforms){
  const meter=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const axis=new T.Vector3()
  const sun={value:axis}
  const edge={value:new T.Vector2()}
  const pass=new FullScreenQuad(new T.ShaderMaterial({
    wgslProgram:'sky/glare',
    depthTest:false,depthWrite:false,
    uniforms:{depth:uniforms.depth,weatherSky:uniforms.weatherSky,sunVector:uniforms.sunVector,
      clip:uniforms.clip,solarScale:uniforms.solarScale,sun,edge}
  }))
  uniforms.sunMeter={value:meter.texture}
  return camera=>{
    if(!uniforms.weatherMode.value||uniforms.sunVector.value.y<-.071)return
    axis.copy(uniforms.sunVector.value).transformDirection(camera.matrixWorldInverse)
    const m=camera.projectionMatrix.elements
    edge.value.set(m[0]*.5,m[5]*.5)
    const prev=renderer.getRenderTarget()
    renderer.setRenderTarget(meter)
    pass.render(renderer)
    renderer.setRenderTarget(prev)
  }
}
