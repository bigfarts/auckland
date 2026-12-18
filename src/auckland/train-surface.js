import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'
import {probeOrigin} from '../reflections.js'
import {regionalSun} from './daylight.js'

// A plug door moves out of the weather seal before the leaves separate.
// On the high-floor cars the lower tread deploys first and retracts last.

export function trainMaterial(view,labels,glazing){
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,transparent:glazing})
  if(glazing){
    m.forceSinglePass=false
    m.blending=T.CustomBlending
    m.blendSrc=T.SrcAlphaFactor
    m.blendDst=T.OneMinusSrcAlphaFactor
    m.blendSrcAlpha=T.ZeroFactor
    m.blendDstAlpha=T.ZeroFactor
  }
  const cabin=m.userData.cabinView={value:0}
  m.customProgramCacheKey=()=>glazing?'rail glazing':'rail finish'
  m.onBeforeCompile=s=>{
    if(glazing)s.defines={...s.defines,TRAIN_GLAZING:1}
    Object.assign(s.uniforms,view.weather,{trainSheet:{value:labels.texture},trainNetwork:{value:labels.network},
      probeOrigin,reflectedStreet,
      railTime:view.weather.weatherTime,railRain:view.weather.rainLevel,cabinView:cabin})
  }
  return regionalSun(m,view.overview)
}
