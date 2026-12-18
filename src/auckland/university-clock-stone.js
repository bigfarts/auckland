import * as T from '../../vendor/three/three.module.js'

// Fine, closely bedded ashlar at the entrance. The transepts and much
// of the lower wings use a markedly rougher rock-face finish. Both use
// metre-aligned keyed joints, with chipped stone responding to daylight.
export function stoneMaterial(mat){
  const face=mat.oldArtsStone=new T.MeshLambertMaterial({vertexColors:true})
  face.customProgramCacheKey=()=> 'Old Arts limestone'
  face.onBeforeCompile=s=>{
    s.uniforms.stoneGrain={value:mat.plaster.map}
  }
}
