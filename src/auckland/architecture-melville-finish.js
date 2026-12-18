// The portico, maple lining and seating in the public room at
// Freyberg Place. See Stevens Lawson's Ellen Melville Centre gallery.
import * as T from '../../vendor/three/three.module.js'

export function melvilleMaterial(mat){
  const m=mat.melville=new T.MeshLambertMaterial({vertexColors:true})
  m.customProgramCacheKey=()=> 'Ellen Melville community room'
}
