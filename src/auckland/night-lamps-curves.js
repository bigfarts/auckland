// The HDR scene stores surface tags in alpha. Between .8359 and .9532
// a half float can represent each multiple of 1/2048 exactly. Pack an
// azimuth into 80 steps on posts or 144 on bark. The lamp pass recovers
// slope from depth, so these surfaces keep their smooth normals without
// another target or texture read. LDR reflection probes keep their alpha.
export function curvedFace(s,renderer,weather,wood=false,kerb=false){
  if(!renderer?.extensions.has('EXT_color_buffer_float'))return
  s.uniforms.curveNight=weather?.nightLevel||{value:0}
  // Kerb concrete also supplies the street power poles. Only upright
  // sides of shafts may relinquish their film marker. A pipe cap can
  // share the normals of the sides, so check the face plane itself.
  const face=kerb?`
    vec3 face=cross(dFdx(vViewPosition),dFdy(vViewPosition));
    float rise=dot(face,mat3(viewMatrix)[1]);
  `:''
  const allowed=kerb?'rise*rise<.0289*dot(face,face)':'gl_FragColor.a>.99'
  const test=wood?'true':'dot(fwidth(vNormal),vec3(1.))>.00012&&'+allowed
  const mark=wood?'1808.+36.*phase':'1712.+20.*phase'
  s.fragmentShader='uniform float curveNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    #include <opaque_fragment>
    #ifndef FLAT_SHADED
    if(curveNight>.001){
      ${face}
      if(${test}){
        vec3 n=mix(nonPerturbedNormal,normal,${wood?'.381':'.173'});
        vec3 axis=transpose(mat3(viewMatrix))*n;
        float arc=axis.x/max(.0001,abs(axis.x)+abs(axis.z));
        float phase=axis.z>=0.?1.+arc:3.-arc;
        gl_FragColor.a=(${mark})/2048.;
      }
    }
    #endif
  `)
}

export function curvedMaterials(mat){
  for(const key of ['paint','metal','iron','kerb','aggregate','plaster','lookoutRail']){
    const m=mat[key]
    if(!m?.isMaterial||m.transparent)continue
    const compile=m.onBeforeCompile,cache=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>cache+(key==='kerb'?' lamp shaft':' lamp curvature')
    m.onBeforeCompile=function(s,r){
      compile.call(this,s,r)
      curvedFace(s,r,mat.weather,false,key==='kerb')
    }
  }
}
