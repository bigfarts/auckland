// Closed outdoor basins. Coordinates are metres on the water plane.
// The submerged pattern is evaluated at the refracted floor hit. This
// preserves its parallax at eye height without a second scene render.
import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'
import {probeOrigin} from '../reflections.js'

// Individual chips share a continuous world-scale grout grid even
// where the shaped pieces of the mosaic change colour.
export function civicMosaic(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,map:mat.plaster.map,
    roughness:.604,side:T.DoubleSide,bumpMap:mat.plaster.map,bumpScale:.0017})
  m.customProgramCacheKey=()=> 'Small-format civic mosaic'
  return m
}

export function cityPool(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,map:mat.aggregate.map,
    roughness:.186,metalness:0,envMapIntensity:.128})
  m.customProgramCacheKey=()=> 'Outdoor pool'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather,{reflectedStreet,probeOrigin})
  }
  return m
}
