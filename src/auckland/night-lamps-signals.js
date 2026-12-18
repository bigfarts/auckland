// These LEDs are already luminous in daytime. At night the display
// dims but the road's blue ambient grade must not change the aspect's
// hue. Keep the glass out of the street light pass. Relighting the
// inactive pedestrian mask can otherwise show both figures at once.

export function laneArrows(mat){
  for(const lamp of [mat.greenSignal,mat.redSignal]){
    lamp.customProgramCacheKey=()=> 'LED lane control'
    lamp.onBeforeCompile=s=>{
      s.uniforms.signalNight=mat.weather.nightLevel
      s.uniforms.signalGrade=mat.weather.sceneGrade
    }
  }
}
