import * as T from '../../vendor/three/three.module.js'
import {paneInputs} from './pane-reflection.js'
import {probeOrigin} from '../reflections.js'
import {reflectedStreet} from '../materials.js'

// A nearly smooth dielectric still reflects a small solid angle. Select a
// physical lobe width in the street probe's own mip pyramid. Bounding the
// footprint also avoids blocky texels at grazing angles or at the jamb.

export function paneMaterials(mat,shopStock){
  // Analytic, single-channel darkening. It neither samples scene colour
  // nor consumes a shadow map or another texture unit.
  mat.archRecess=new T.ShaderMaterial({
    wgslProgram:'architecture/recess',
    vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,
    // Darken RGB only. Preserve the opaque surface tag under each
    // contact shadow, especially over self-lit shop windows.
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    polygonOffsetFactor:-.224,polygonOffsetUnits:-.586
  })
  const glass=mat.housePane=new T.MeshLambertMaterial({vertexColors:true})
  glass.customProgramCacheKey=()=> 'Auckland domestic casements'
  glass.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{reflectedStreet,probeOrigin,shopStock,...paneInputs})
  }
  const rail=mat.balustrade=new T.MeshPhongMaterial({vertexColors:true,specular:0xabbab9,
    shininess:74,side:T.DoubleSide,transparent:true,opacity:.373,depthWrite:false})
  rail.customProgramCacheKey=()=> 'Auckland safety glazing'
  rail.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{reflectedStreet,probeOrigin})
  }
}
