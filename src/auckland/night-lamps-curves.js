// The HDR scene stores surface tags in alpha. Between .8359 and .9532
// a half float can represent each multiple of 1/2048 exactly. Pack an
// azimuth into 80 steps on posts or 144 on bark. The lamp pass recovers
// slope from depth, so these surfaces keep their smooth normals without
// another target or texture read. LDR reflection probes keep their alpha.
export function curvedFace(s,renderer,weather){
  if(!renderer?.extensions.has('EXT_color_buffer_float'))return
  s.uniforms.curveNight=weather?.nightLevel||{value:0}
}

export function curvedMaterials(mat){
  for(const key of ['paint','metal','binSheet','iron','kerb','aggregate','plaster','lookoutRail']){
    const m=mat[key]
    if(!m?.isMaterial||m.transparent)continue
    const compile=m.onBeforeCompile,cache=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>cache+(key==='kerb'?' lamp shaft':' lamp curvature')
    m.onBeforeCompile=function(s,r){
      compile.call(this,s,r)
      curvedFace(s,r,mat.weather)
    }
  }
}
