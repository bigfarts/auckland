import {twinTrayOffset} from './night-lamps-tunnels.js'

// Interior luminance is independent of the outdoor cloud shadow and
// rain. A modest day/night adjustment simulates the road lighting
// controller. Alpha .775 marks a graded surface, .792 dry tunnel paving.

export function tunnelMaterials(mat,T){
  const liner=mat.tunnelLiner=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  liner.customProgramCacheKey=()=> 'Tunnel wall panels and lamp carriers'
  liner.onBeforeCompile=s=>{
    s.uniforms.nightLevel=mat.weather.nightLevel
    s.uniforms.boreGrain={value:mat.stoneGrain}
  }
  for(const [name,offset] of [['tunnelRoad',0],['tunnelTwinRoad',twinTrayOffset]]){
    const road=mat[name]=mat.motorway.clone()
    const finish=mat.motorway.onBeforeCompile
    road.customProgramCacheKey=()=> 'Motorway under tunnel lighting'
    road.onBeforeCompile=(s,renderer)=>{
      finish.call(road,s,renderer)
      s.uniforms.nightLevel=mat.weather.nightLevel
      s.uniforms.trayOffset={value:offset}
    }
  }
}
