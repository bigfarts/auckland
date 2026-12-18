import * as T from '../../vendor/three/three.module.js'

// On the historic tower the opal glass is divided by twelve radial
// metalwork motifs and a narrow outer minute track. Evaluate them in
// the plane of each dial so all four hands use Auckland civil time.

export function ferryDial(){
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  mat.customProgramCacheKey=()=> 'Quay Street opal clock'
  return mat
}
