// Optical finish for a two-sided hanging street mirror. The worker stores
// each vertex's horizontal offset from the suspension axis in map metres.
// Pivot about that axis, transforming the optical normal with the metal.
// The street probe is the one already used by every other reflective pane.
import {mirrorMaterial} from '../mirrors.js'

export function hangingMirror(weather){
  const m=mirrorMaterial()
  const compile=m.onBeforeCompile
  // During the probe pass the shared cubemap points at its empty
  // fallback. Suppress this one disc there, avoiding a black self-image
  // without another cubemap or a second street traversal.
  const capturing={value:false}
  m.onBeforeRender=renderer=>{
    capturing.value=renderer.getRenderTarget()?.isWebGLCubeRenderTarget===true
  }
  m.customProgramCacheKey=()=> 'Pivoted street mirror'
  m.onBeforeCompile=s=>{
    compile(s)
    Object.assign(s.uniforms,{windVector:weather.windVector,weatherTime:weather.weatherTime,capturing})
  }
  return m
}
