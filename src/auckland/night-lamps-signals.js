// These LEDs are already luminous in daytime. At night the display
// dims but the road's blue ambient grade must not change the aspect's
// hue. Keep the glass out of the street light pass. Relighting the
// inactive pedestrian mask can otherwise show both figures at once.
export const signalExposure=`
uniform float signalNight;
uniform vec3 signalGrade;
vec4 signalLight(vec3 rgb,bool lit){
  if(signalNight<=.052)return vec4(rgb,1.);
  if(!lit)return vec4(rgb,.625);
  float dusk=smoothstep(.052,.836,signalNight);
  vec3 afterDark=.257*rgb/max(signalGrade,vec3(.009));
  return vec4(mix(rgb,afterDark,dusk),.625);
}
`

export function laneArrows(mat){
  for(const lamp of [mat.greenSignal,mat.redSignal]){
    lamp.customProgramCacheKey=()=> 'LED lane control'
    lamp.onBeforeCompile=s=>{
      s.uniforms.signalNight=mat.weather.nightLevel
      s.uniforms.signalGrade=mat.weather.sceneGrade
      s.fragmentShader=signalExposure+s.fragmentShader.replace('#include <opaque_fragment>',`
        #include <opaque_fragment>
        gl_FragColor=signalLight(gl_FragColor.rgb,true);`)
    }
  }
}
