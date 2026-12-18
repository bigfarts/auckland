import * as T from '../../vendor/three/three.module.js'

// Project the eye through the guard mesh onto the next deck. Bays have the
// same 2.57 m parking pitch as the visible columns. One opaque draw call
// handles ceiling ribs, strip lighting and cars, also at the distant LOD.

export function parkingMaterial(mat){
  const wearing=mat.archDeck=new T.MeshLambertMaterial({
    vertexColors:true,normalMap:mat.path?.normalMap??null,normalScale:new T.Vector2(.245,.245)
  })
  wearing.customProgramCacheKey=()=> 'Exposed concrete wearing course'
  const material=mat.archParking=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  material.customProgramCacheKey=()=> 'Auckland parking structure'
}
