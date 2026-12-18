import * as T from '../../vendor/three/three.module.js'

// Staggered round perforations, 28 mm between centres. Preserve the
// ratio of metal to open sky once a hole occupies less than a pixel.
// The panel recedes to nearly solid at a grazing viewing angle.
export function portersScreen(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.31,
    transparent:true,depthWrite:false,side:T.DoubleSide})
  m.forceSinglePass=true
  m.customProgramCacheKey=()=> 'Porters Avenue aluminium guard'
  return m
}
