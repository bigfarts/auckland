// Outdoor platform access. The worker supplies two coordinates in metres,
// measured from the end of a pour and from each kerb. Negative V marks a
// step, and signed U then runs back from or down the lip of the tread.
// The actual aggregate stays in world space across seams and worker cells.
import * as T from '../../vendor/three/three.module.js'

// Perturbation in the actual tangent plane, including angled pours and
// stair nosings. Derivatives are filtered by the observed screen footprint.

export function castSurface(mat){
  const m=new T.MeshStandardMaterial({map:mat.aggregate.map,roughness:.829,vertexColors:true})
  m.customProgramCacheKey=()=> 'Precast station approaches'
  m.onBeforeCompile=s=>{
    s.uniforms.footGrain={value:mat.fractures||mat.aggregate.map}
  }
  return m
}
