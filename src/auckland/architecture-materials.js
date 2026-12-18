import * as T from '../../vendor/three/three.module.js'
import {probeOrigin} from '../reflections.js'
import {reflectedStreet} from '../materials.js'
import {paneMaterials} from './architecture-panes.js'
import {finishes} from './architecture-finishes.js'
import {fixtureMaterials} from './architecture-light.js'
import {roofMaterials} from './architecture-roof-shader.js'
import {stadiumMaterials} from './architecture-membrane.js'
import {greenhouseMaterial} from './architecture-service-glazing.js'
import {sacredMaterials} from './architecture-sacred-material.js'
import {parkingMaterial} from './architecture-park-material.js'
import {inventories} from './architecture-interiors.js'
import {printMaterial} from './architecture-print.js'
import {universityMaterials} from './university.js'
import {campbellMaterial} from './architecture-campbell-finish.js'
import {melvilleMaterial} from './architecture-melville-finish.js'
import {ferryDial} from './quay-dial.js'
import {flagMaterial} from './harbour.js'

export function architectureMaterials(mat,quality=0,home=null){
  finishes(mat)
  roofMaterials(mat)
  const shopStock={value:inventories(quality,home)}
  paneMaterials(mat,shopStock)
  parkingMaterial(mat)
  sacredMaterials(mat)
  stadiumMaterials(mat)
  greenhouseMaterial(mat)
  // Local lanterns and counter strip lights. Enclosed rooms need a
  // contribution from the fittings as well as the outside light probes.
  fixtureMaterials(mat)
  mat.archPrint=printMaterial()
  universityMaterials(mat)
  mat.ferryDial=ferryDial()
  mat.quayEnsign=flagMaterial()
  const aisle=mat.archAisle=new T.MeshLambertMaterial({vertexColors:true})
  aisle.customProgramCacheKey=()=> 'Diffused light along an indoor arcade'
  aisle.onBeforeCompile=s=>{
    s.uniforms.shopStock=shopStock
  }
  campbellMaterial(mat)
  melvilleMaterial(mat)
  const glass=mat.urbanGlass=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  glass.customProgramCacheKey=()=> 'Auckland bays and shopfronts'
  glass.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{reflectedStreet,probeOrigin,shopStock,castStone:{value:mat.plaster.map},clay:{value:mat.brick.map}})
  }
}
