import * as T from '../../vendor/three/three.module.js'

// The worker sends the same four-sided cable to the eye and shadow passes.
// For the eye, lay its two visible edges across the view ray and
// integrate the circular silhouette over the screen pixel. Distant
// conductors remain thin in the gaps between closer insulators.
export function conductorMaterial(){
  const material=new T.MeshLambertMaterial({transparent:true,vertexColors:true})
  const viewport=new T.Vector4(),pixel={value:1/512}
  material.onBeforeRender=renderer=>{
    pixel.value=2/Math.max(1,renderer.getCurrentViewport(viewport).w)
  }
  material.customProgramCacheKey=()=> 'Auckland overhead conductors'
  material.onBeforeCompile=s=>{
    s.uniforms.wirePixel=pixel
  }
  return material
}
