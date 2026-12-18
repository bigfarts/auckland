// A single lamp-lit material for the double-height public vestibule.
// UV.x packs the finish index and a local metric coordinate. Surface
// gradients and shadow lengths below are in metres in the architect's
// floor plan, so seals, tiles and dirt line up across separate meshes.
import * as T from '../../vendor/three/three.module.js'
import {probeOrigin} from '../reflections.js'
import {reflectedStreet} from '../materials.js'

export function campbellMaterial(mat){
  const m=mat.campbell=new T.MeshLambertMaterial({vertexColors:true})
  m.customProgramCacheKey=()=> 'Campbell House reception'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{reflectedStreet,probeOrigin})
  }
}
