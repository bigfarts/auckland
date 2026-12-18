// NZTA RTS 14 (2026), ch. 5, and note 20-20. Warning slabs are 300 mm
// square with a continuous 50 mm grid of truncated domes. Keep the texture
// anchored to the ramp's measured arc length as it bends around a kerb.
import * as T from '../../vendor/three/three.module.js'

export function tactileMaterial(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.754})
  m.customProgramCacheKey=()=> 'Auckland tactile warning tiles'
  m.onBeforeCompile=s=>{
    s.uniforms.gritSource={value:mat.aggregate.map}
  }
  return m
}
