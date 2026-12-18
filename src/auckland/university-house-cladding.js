import * as T from '../../vendor/three/three.module.js'

// The principal range is timber carved to imitate dressed masonry.
// The narrow horizontal laps of the side wings are a different cut.
// Keep both pitches in metres so the boards turn the corners at the
// same height. Small paint and wood-grain variation stays on the wall.

export function houseMaterials(mat){
  const m=mat.governmentBoards=new T.MeshLambertMaterial({vertexColors:true})
  m.customProgramCacheKey=()=> 'Government House cut timber'
}
