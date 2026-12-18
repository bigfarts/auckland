import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'

// Pillows carry continuous UVs from the perimeter model. The bulge changes
// both the reflection direction and opacity at the perimeter of every panel,
// revealing the lit concrete promenade behind the double membrane.
export function stadiumMaterials(mat){
  const film=mat.edenFilm=new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.612,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  const seat=mat.edenSeats=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  for(const m of [film,seat]){
    m.customProgramCacheKey=()=>m===film?'Auckland air cushions':'Auckland stadium seating'
    m.onBeforeCompile=shader=>{
      if(m===film){
        shader.uniforms.reflectedStreet=reflectedStreet
      }
    }
  }
}
