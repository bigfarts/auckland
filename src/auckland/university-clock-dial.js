// The four dials have an opal outer minute band and a twelve-spoke
// inner ring with a diamond at each hour. The two enamel hands use
// Auckland local time, including when viewed from the skyline.
import * as T from '../../vendor/three/three.module.js'

export function clockMaterials(mat){
  const face=mat.oldArtsDial=new T.MeshLambertMaterial({vertexColors:true})
  face.customProgramCacheKey=()=> 'Lippincott clock'
}
