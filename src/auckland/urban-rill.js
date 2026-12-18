// Shallow reflecting trays and rills. Tray UVs measure lateral distance
// and distance to the next fall. A negative first coordinate marks the
// curved falling sheet, with phase measured along the water's trajectory.
import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'
import {probeOrigin} from '../reflections.js'

export function cityRill(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,map:mat.aggregate.map,
    roughness:.117,metalness:.124,envMapIntensity:.194,side:T.DoubleSide})
  m.customProgramCacheKey=()=> 'Shallow civic rill'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather,{reflectedStreet,probeOrigin})
  }
  return m
}
