import * as T from '../../vendor/three/three.module.js'

// Analytic coverage of a repeating pair of cords. Integrating the width
// over one pixel preserves a faint, open mesh at distance instead of
// creating a solid card or alternating black and white stripes on camera
// motion. UV metres are local to the net, independent of map coordinates.
export function twineMaterial(){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,depthWrite:false})
  material.forceSinglePass=true
  material.customProgramCacheKey=()=> 'Auckland cord nets and chain wire'
  return material
}
