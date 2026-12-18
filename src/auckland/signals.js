import * as T from '../../vendor/three/three.module.js'
import {Build} from '../mesh.js'
import {junctionState} from './junctions.js'

// The lens state is evaluated in HDR, from the same clock and approach
// phase as the driver. Z is local to the housing and faces the viewer.
export function signalMaterial(weather){
  return new T.ShaderMaterial({
    wgslProgram:'traffic/signals',
    uniforms:{seconds:junctionState,signalNight:weather?.nightLevel??{value:0},
      signalGrade:weather?.sceneGrade??{value:new T.Vector3(1,1,1)}}
  })
}
export function lens(b,x,y,z,r,phase,i,arrow=0){
  const c=new T.Color(phase,i,arrow)
  b.face('diode',c,[x-r,y-r,z],[x+r,y-r,z],[x+r,y+r,z],[x-r,y+r,z],
    [-1,-1,1,-1,1,1,-1,1])
}
export function liveSignals(scene,signals){
  if(!signals?.length)return
  const light=signalMaterial()
  light.userData.casts=false
  const builder=new Build(scene,{diode:light})
  for(const {x,y,z,angle,green} of signals){
    builder.at(x,y,z,angle,()=>{
      for(let i=0;i<3;i++)lens(builder,.316,3.61-.36*i,.297,.12,green?0:24,i)
      builder.at(-.051,2.43,-.18,Math.PI/2,()=>{
        for(let i=0;i<2;i++)lens(builder,0,.126-.252*i,.126,.11,green?0:24,3+i)
      })
    })
  }
  builder.flush('Ponsonby Road signals',218)
}
