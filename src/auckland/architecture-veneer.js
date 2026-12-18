// Running bond for ordinary clay veneer. A 230 x 76 mm stretcher and
// nominal 10 mm joints produce 48.45 bricks per square metre. Draw each
// course continuously, including the breaks for doors and windows.
import * as T from '../../vendor/three/three.module.js'

export function veneerUV(p,l,r,a,c){
  // y is the building datum, even on the short return of a reveal.
  // Reserve a 128 metre vertical range per finish so the shader can
  // distinguish different firing lots without splitting a mesh batch.
  const phase=32+128*(((p?.rowSalt??p?.salt??0)&15)+(p?.modern?16:0))
  return [l,a+phase,r,a+phase,r,c+phase,l,c+phase]
}

export function veneerMaterial(map,clay){
  const mat=new T.MeshStandardMaterial({
    vertexColors:true,roughness:.838,map,bumpMap:map
  })
  mat.customProgramCacheKey=()=> 'Auckland clay veneer'
  mat.onBeforeCompile=s=>{
    s.uniforms.claySample={value:clay}
  }
  return mat
}
