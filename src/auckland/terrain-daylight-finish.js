// Filtered daylight still illuminates the walls and road between the
// ribs. Apply the weather response to that component only. The warm
// wash from the recessed fittings remains visible under a night sky.
export function lightWellMaterials(mat,T){
  const wall=mat.galleryWall=mat.pierFace.clone()
  const road=mat.galleryRoad=mat.motorway.clone()
  const paint=mat.galleryLamp=new T.MeshBasicMaterial({vertexColors:true})
  paint.customProgramCacheKey=()=> 'Recessed road lights'
  paint.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight*=2.72;
      #include <opaque_fragment>
      gl_FragColor.a=.775;
    `)
  }
  const chain=mat.motorway.onBeforeCompile
  for(const m of [wall,road]){
    const tar=m===road
    m.customProgramCacheKey=()=>tar?'Daylight screen chipseal':'Daylight screen panels'
    m.onBeforeCompile=(s,r)=>{
      if(tar)chain.call(m,s,r)
      s.uniforms.coverGrade=mat.weather.sceneGrade
      s.uniforms.coverNight=mat.weather.nightLevel
      s.fragmentShader='uniform vec3 coverGrade;\nuniform float coverNight;\n'+s.fragmentShader
        .replace('#include <opaque_fragment>',`
        vec3 coverSun=outgoingLight*coverGrade;
        vec3 coverTint=vec3(1.,.821,.606);
        ${tar?`
        // Warm, shallow highlights below each lamp row. Preserve the
        // sampled lane paint and grain, including the crossfall.
        float span=abs(vMapUv.x*4.65);
        float lobe=smoothstep(.4,5.6,span);
        vec3 coverGlow=diffuseColor.rgb*coverTint*(.49+.18*lobe);
        `:`
        vec2 wall=vMapUv*2.74;
        float along=abs(mod(wall.x-.74+2.,4.)-2.);
        float below=4.97-wall.y;
        float spread=.31+.34*max(0.,below);
        float wash=spread*spread/(spread*spread+along*along);
        float direct=wash/(.41+below*below);
        float height=smoothstep(.17,2.6,wall.y);
        vec3 coverGlow=diffuseColor.rgb*coverTint*(.139+.071*height+.644*direct);
        `}
        outgoingLight=coverSun+coverGlow*(.654+.173*coverNight);
        #include <opaque_fragment>
        gl_FragColor.a=${tar?'.792':'.775'};
        `)
    }
  }
}
