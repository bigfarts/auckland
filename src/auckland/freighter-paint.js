import * as T from '../../vendor/three/three.module.js'
import {probeOrigin} from '../reflections.js'
import {reflectedStreet} from '../materials.js'

// The plating and pilothouse glazing share one draw. The first six UV
// bands are hull and transom measurements in metres. Band six contains
// the window reveals and their occupancy. Keep the maritime markings on
// the shell so they follow the curvature rather than hovering beside it.
export function shipFinish(view){
  const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:28,specular:0x272e31})
  mat.customProgramCacheKey=()=> 'Weathered hull and pilothouse'
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,view.weather,{reflectedStreet,probeOrigin})
  }
  return mat
}
