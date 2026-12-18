import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'
import {probeOrigin} from '../reflections.js'
import {rainPanes} from './rain-glass.js'

// Real sight lines through the terminal curtain and moving sky in the
// outer leaf. The projected probe resolves pavement, canopy and tree
// silhouettes while etched strips remain in physical pane coordinates.
function glazing(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.098,
    metalness:.237,transparent:true,depthWrite:false,side:T.DoubleSide,envMapIntensity:.59})
  m.forceSinglePass=true
  m.customProgramCacheKey=()=> 'Auckland Airport curtain wall'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather,{reflectedStreet,probeOrigin})
  }
  rainPanes({weather:mat.weather,screenGlass:m})
  return m
}

// Aluminium rainscreen, routed joints and dirt that gathers at the
// panel corners. Surface coordinates are in metres in the bay frame.
function cladding(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.493,
    metalness:.259,side:T.DoubleSide,envMapIntensity:.706})
  m.customProgramCacheKey=()=> 'Terminal rainscreen'
  m.onBeforeCompile=s=>{
    s.uniforms.claddingGrain={value:mat.fractures}
  }
  return m
}

// The arrivals hall has a cool blue-grey polished floor. Facade bays
// carry metric coordinates so the joints turn around the terminal arc.
// Illuminate the stone in two layers. Daylight through the windows still
// responds to the sky, the contribution of the recessed fittings does not.
function indoor(mat,floor){
  const m=new T.MeshStandardMaterial({
    vertexColors:true,roughness:floor?.298:.724,metalness:.02,envMapIntensity:.142
  })
  m.customProgramCacheKey=()=>floor?'Passenger hall paving':'Interior joinery'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather)
    if(floor){
      s.uniforms.chips={value:mat.aggregate.map}
    }
  }
  return m
}

// Fine aggregate paving cast as long rectangular units. Drain slots
// follow the terminal frontage and cut across the slab grout at the sill.
// The route on a raised covered walk uses the same centreline as the
// pavement mask beyond the building. Keep the stripe continuous at the
// transition to the outdoor footpath.
function paving(mat,covered=false){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.752,
    normalMap:mat.path.normalMap,normalScale:new T.Vector2(.197,.197)})
  m.customProgramCacheKey=()=>covered?'Covered walks':'Terminal approach slabs'
  m.onBeforeCompile=s=>{
    s.uniforms.pathAggregate={value:mat.path.map}
    if(covered)s.uniforms.nightLevel=mat.weather.nightLevel
  }
  return m
}

// An anodised screen over the occupied parking decks. A continuous
// perforation coverage replaces individual holes below pixel scale.
export function airportMaterials(mat){
  mat.airportAlloy=new T.MeshStandardMaterial({
    vertexColors:true,roughness:.392,metalness:.226,envMapIntensity:.782
  })
  mat.airportPane=glazing(mat)
  mat.airportClad=cladding(mat)
  mat.airportFloor=indoor(mat,true)
  mat.airportInside=indoor(mat,false)
  mat.airportPavers=paving(mat)
  mat.airportWalk=paving(mat,true)
  const skin=mat.airportScreen=new T.MeshStandardMaterial({
    vertexColors:true,roughness:.437,metalness:.397,side:T.DoubleSide,envMapIntensity:.65
  })
  skin.customProgramCacheKey=()=>'Auckland Transport Hub'
}
