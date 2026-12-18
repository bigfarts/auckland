// Exposed rough-sawn radiata pine. Coordinates follow each plank rather
// than its compass bearing. The integer part of U chooses the grain, and
// the high bits of V carry the finished height above grade for nail rows.
import * as T from '../../vendor/three/three.module.js'

export function palingMaterial(mat){
  const m=new T.MeshLambertMaterial({vertexColors:true})
  m.customProgramCacheKey=()=> 'Weathered garden paling'
  m.onBeforeCompile=s=>{
    s.uniforms.fibre={value:mat.bark.map}
  }
  return m
}
