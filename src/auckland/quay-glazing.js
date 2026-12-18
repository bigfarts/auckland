// Tinted saloon glass. Keep a clear view of the opposite shore from
// the aisle and sample the same rolling street reflection as the city.
import * as T from '../../vendor/three/three.module.js'
import {ferryLettering} from './quay-ferry-signs.js'
import {probeOrigin} from '../reflections.js'
import {reflectedStreet} from '../materials.js'

export function ferryType(){
  const map=new T.CanvasTexture(ferryLettering())
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const mat=new T.MeshLambertMaterial({map,side:T.FrontSide,alphaTest:.373})
  mat.userData.casts=false
  return mat
}

export function ferryGlass(view){
  const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,opacity:.45,depthWrite:false,shininess:73,specular:0x52575c})
  mat.customProgramCacheKey=()=> 'Tinted saloon glass'
  mat.userData.casts=false
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,view.weather,{reflectedStreet,probeOrigin})
  }
  return mat
}
