// A lightly tinted, hand-set pane. Panel coordinates are continuous across
// the barrel roof. The rolled glass bends the reflected sky independently
// of the much larger curvature of the roof.
import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'
import {probeOrigin} from '../reflections.js'
import {rainPanes} from './rain-glass.js'

export function winterGlass(mat){
  const m=mat.winterGlass=new T.MeshPhongMaterial({
    vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,
    specular:0x657276,shininess:64
  })
  m.forceSinglePass=true
  m.customProgramCacheKey=()=> 'Auckland Wintergardens rolled glass'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather,{reflectedStreet,probeOrigin})
  }
  rainPanes({screenGlass:m,weather:mat.weather})

  const water=mat.winterWater=new T.MeshPhongMaterial({
    vertexColors:true,specular:0xaac1b3,shininess:76
  })
  water.customProgramCacheKey=()=> 'Tropical House basin'
  water.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather,{reflectedStreet,probeOrigin})
  }
  const foliage=mat.winterPetal=new T.MeshLambertMaterial({
    vertexColors:true,side:T.DoubleSide
  })
  foliage.customProgramCacheKey=()=> 'Wintergarden folded blades'
  foliage.onBeforeCompile=s=>{
    s.uniforms.winterFill=mat.weather?.diffuseFlux||{value:new T.Vector3(1,1,1)}
  }
}
