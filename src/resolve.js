import * as T from '../vendor/three/three.module.js'
import {FullScreenQuad} from '../vendor/three/Pass.js'

function stage(wgslProgram,uniforms,defines={}){
  return new FullScreenQuad(new T.ShaderMaterial({
    wgslProgram,
    uniforms,defines,depthWrite:false,depthTest:false
  }))
}

// Light scattered by the optics. Derive the source from visible HDR
// radiance, so a twig or a roof can occlude the bright disc of the sun.
export function optics(renderer,source,quality){
  const light=new T.WebGLRenderTarget(1,1,{
    depthBuffer:false,type:source.texture.type,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  })
  const prefilter=stage('resolve/prefilter',{image:{value:source.texture}})
  const present=stage('resolve/present',{image:{value:null},acutance:{value:.533}},{QUALITY:quality})
  function update(input=source){
    prefilter.material.uniforms.image.value=input.texture
    light.setSize(Math.max(1,input.width>>1),Math.max(1,input.height>>1))
    renderer.setRenderTarget(light)
    prefilter.render(renderer)
  }
  function show(image,reconstruct){
    present.material.uniforms.acutance.value=reconstruct?0.843:.533
    present.material.uniforms.image.value=image
    present.render(renderer)
  }
  return {show,update,light}
}

// Keep the motion history on the display grid. The street pass can now
// alternate between lower-resolution samples without blurring the history
// through successive stretches, or discarding it every time we start moving.
export function reconstruction(uniforms,source){
  const offset={value:new T.Vector2()}
  const pass=stage('resolve/temporal',{
    fresh:{value:source.texture},previous:uniforms.previous,
    offset,pixel:uniforms.pixel,span:uniforms.span,oldClipFromView:uniforms.oldClipFromView,
    reuse:{value:false}
  })
  return function apply(renderer,canReuse,dx,dy){
    offset.value.set(dx,-dy)
    pass.material.uniforms.reuse.value=canReuse
    pass.render(renderer)
  }
}
