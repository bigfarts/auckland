import * as T from '../../vendor/three/three.module.js'
import {probeOrigin} from '../reflections.js'
import {reflectedStreet} from '../materials.js'

// One opaque scattering layer for diffusing horticultural glazing. A
// second, offset layer carries the shadows of the inner frame and the
// screened nursery rows. Keeping depth allows the rain, fog and contact
// shadow passes to use the actual envelope instead of the ground behind.
export function greenhouseMaterial(mat){
  const m=mat.growPane=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.customProgramCacheKey=()=> 'Horticultural glazing'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather,{probeOrigin,reflectedStreet})
  }
}
