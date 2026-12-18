import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'

// Leaded panes with tinted transmission are distinct from parallax rooms.
// Use metric coordinates for the lead cames and cut-glass imperfections.
export function sacredMaterials(mat){
  for(const id of ['cathedralGlass','archSlate']){
    const m=mat[id]=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    m.customProgramCacheKey=()=>id+' Auckland'
    m.onBeforeCompile=s=>{
      if(id==='cathedralGlass'){
        s.uniforms.reflectedStreet=reflectedStreet
      }
    }
  }
}
