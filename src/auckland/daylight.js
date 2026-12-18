import * as T from '../../vendor/three/three.module.js'
import {sunDir} from '../materials.js'

// All transient surfaces, including instanced crowns, share a rolling
// cascade. Keep the baked surfaces on their own calibrated light field.
export function regionalSun(m,overview){
  if(!overview||!m?.isMaterial||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial)||m.userData.regionalSun)return m
  const hook=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.userData.regionalSun=true
  // The opaque pass stores the material at the resolved depth in alpha.
  // Blend the colour of transparent panels over it, keeping that tag.
  // Otherwise railings over leaves can spuriously mark a prelit tunnel.
  if(m.transparent&&!m.depthWrite&&m.blending===T.NormalBlending){
    m.blending=T.CustomBlending
    m.blendSrc=m.premultipliedAlpha?T.OneFactor:T.SrcAlphaFactor
    m.blendDst=T.OneMinusSrcAlphaFactor
    m.blendSrcAlpha=T.ZeroFactor
    m.blendDstAlpha=T.OneFactor
  }
  m.customProgramCacheKey=()=> 'Auckland daylight '+key
  m.onBeforeCompile=(s,r)=>{
    hook.call(m,s,r)
    Object.assign(s.uniforms,overview)
    if(m.userData.vegetation&&!m.userData.trunk)s.defines={...s.defines,CROWN_SCATTER:1}
    s.uniforms.solarAxis={value:sunDir}
  }
  return m
}
export function daylight(mat,overview){
  mat.overview=overview
  for(const item of Object.values(mat))regionalSun(item,overview)
}
