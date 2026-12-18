import {deckGain} from './terrain-lanes.js'
import * as T from '../../vendor/three/three.module.js'

// Analytic markings in the sloping road's metre coordinates. Coverage is
// integrated across the pixel so white thermoplastic stays white, even
// at grazing angles. No coplanar decal meshes or screen-space dashes.
// The ground shader and elevated surfaces use the same 4.65 m scan.
// Integrate individual fractured faces into the binder as they become
// too small to resolve. All three inputs already have filtered mips.
export function chipseal(mat){
  const material=new T.MeshStandardMaterial({map:mat.road.map,normalMap:mat.road.normalMap,
    normalScale:new T.Vector2(.37,.37),roughness:.877,vertexColors:true,side:T.DoubleSide})
  material.customProgramCacheKey=()=> 'Motorway chipseal'
  material.onBeforeCompile=s=>{
    s.uniforms.fractures={value:mat.fractures}
    s.uniforms.stoneGrain={value:mat.stoneGrain}
  }
  return material
}

// The epoxy wearing course on the steel deck has much finer texture than
// the weathered city roads. Keep chip detail, subtract the broad low
// frequencies of the scan and add the polish along each wheel path.
export function deckSurface(mat){
  const deck=new T.MeshStandardMaterial({map:mat.road.map,normalMap:mat.road.normalMap,
    roughness:.891,normalScale:new T.Vector2(.245,.245),vertexColors:true})
  deck.userData.tile=4.65
  deck.customProgramCacheKey=()=> 'Harbour deck'
  deck.onBeforeCompile=s=>{
    s.uniforms.stoneGrain={value:mat.stoneGrain}
  }
  return deck
}

// The surface under painted local bridges uses the regular street
// aggregate, height and crack maps. A continuous lane coordinate lets
// the polished tracks turn with the kerbs. No extra samplers or passes.
export function bridgeRoad(mat){
  const road=mat.road.clone(),finish=mat.road.onBeforeCompile
  // Account for the pale deck vertex tint as well as the warm mean
  // of the asphalt scan. Paths and coloured resin keep their own tint.
  road.color.multiply(new T.Color(...deckGain))
  road.customProgramCacheKey=()=> 'Local bridge asphalt'
  road.onBeforeCompile=(s,renderer)=>{
    finish.call(road,s,renderer)
  }
  return road
}
