import {rainPanes} from './rain-glass.js'

// The main HDR target already uses A for motion and emission flags.
// Record a wettable material only in the reserved interval [0.30, 0.50].
// Keeping these flags on the actual rendered pixels also preserves all
// cutouts, markings, opaque overlays and kerb edges for the wet pass.
const types={
  road:.3125,bridgeRoad:.3125,motorway:.3125,stripe:.3125,resin:.3125,
  path:.375,kerb:.375,court:.375,lookoutDeck:.375,tihiMesh:.375,tihiDeck:.375,basaltWall:.375,
  roof:.4375,archIron:.4375,panTiles:.5
}
const tagged=new WeakSet()
export function rainMaterials(mat){
  rainPanes(mat)
  for(const [id,mark] of Object.entries(types)){
    const material=mat[id]
    if(!material?.isMaterial||material.transparent||tagged.has(material))continue
    tagged.add(material)
    const compile=material.onBeforeCompile
    const key=material.customProgramCacheKey()
    material.customProgramCacheKey=()=>key+' rain '+mark
    material.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer)
      shader.fragmentShader=shader.fragmentShader.replace(
        '#include <opaque_fragment>',`#include <opaque_fragment>
        gl_FragColor.a=`+mark+';')
    }
  }
}
export function rainGround(shader){
  shader.fragmentShader=shader.fragmentShader.replace(
    '#include <opaque_fragment>',`#include <opaque_fragment>
    if(planeBand<.5||sealedTar>.5)gl_FragColor.a=.3125;
    else if(max(hardstand,constructed)>.5)gl_FragColor.a=.375;`)
}
