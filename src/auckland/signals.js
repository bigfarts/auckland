import * as T from '../../vendor/three/three.module.js'
import {Build} from '../mesh.js'
import {junctionState,cycle} from './junctions.js'
import {signalExposure} from './night-lamps-signals.js'

// The lens state is evaluated in HDR, from the same clock and approach
// phase as the driver. Z is local to the housing and faces the viewer.
export function signalMaterial(weather){
  return new T.ShaderMaterial({
    uniforms:{seconds:junctionState,signalNight:weather?.nightLevel??{value:0},
      signalGrade:weather?.sceneGrade??{value:new T.Vector3(1,1,1)}},
    vertexShader:`
      attribute vec3 color;
      varying vec3 state;
      varying vec2 point;
      void main(){
        state=color;
        point=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:signalExposure+`
      uniform float seconds;
      varying vec3 state;
      varying vec2 point;
      float limb(vec2 p,vec2 a,vec2 b){
        vec2 s=b-a;
        return length(p-a-s*clamp(dot(p-a,s)/dot(s,s),0.,1.));
      }
      float figure(vec2 p,bool walk){
        float g=walk?1.:0.;
        float shape=length(p-vec2(.13*g,.684))-.154;
        shape=min(shape,limb(p,vec2(.06*g,.33),vec2(-.036*g,-.127))-.132);
        for(int j=0;j<2;j++){
          float s=float(j)*2.-1.;
          vec2 foot=vec2(s*(.137+.314*g),-.734+step(s,0.)*.106*g);
          vec2 knee=mix(foot,vec2(0.,-.075),.51)+vec2(.104*g,0.);
          vec2 shoulder=vec2(s*.107,.386);
          vec2 elbow=vec2((.237+.127*g)*s,.227);
          vec2 hand=vec2((.25+.27*g)*s,.002+.184*g*(s+1.));
          shape=min(shape,limb(p,vec2(s*.071,-.094),knee)-.093);
          shape=min(shape,limb(p,knee,foot)-.09);
          shape=min(shape,limb(p,shoulder,elbow)-.078);
          shape=min(shape,limb(p,elbow,hand)-.071);
        }
        float width=min(.142,.46*length(fwidth(p)));
        return 1.-smoothstep(-.009-width,.009+width,shape);
      }
      void main(){
        float t=mod(seconds+state.x,${cycle}.);
        float selected=t<17.?2.:t<20.?1.:0.;
        float i=state.y;
        bool lit=abs(i-selected)<.42;
        vec3 lamp=i<.5?vec3(5.66,.071,.017):i<1.5?vec3(5.66,1.051,.024):vec3(.061,4.41,.753);
        float r=length(point);
        if(i>2.5){
          bool walk=i>3.5;
          bool activeMan=t>=24.5&&t<33.4;
          bool warn=t>=33.4&&t<43.5;
          bool litMan=walk?activeMan:!activeMan&&(!warn||fract(t*1.48)<.56);
          vec3 ledMan=walk?vec3(.084,4.3,1.03):vec3(6.1,.061,.013);
          float mark=figure(point,walk);
          gl_FragColor=signalLight(vec3(.006,.008,.009)+mark*ledMan*(litMan?1.3:.004),litMan&&mark>.001);
          return;
        }
        if(r>1.)discard;
        vec2 led=fract(point*8.51)-.5;
        float textureMask=mix(1.,.66+.534*step(dot(led,led),.134),
          1.-smoothstep(.012,.105,length(fwidth(point))));
        vec3 albedo=lit?lamp*(1.-.56*r*r)*textureMask:vec3(.012,.013,.013)+lamp*.003;
        if(abs(state.z)>.5){
          vec2 p=vec2(point.x*state.z,abs(point.y));
          float d=min(limb(p,vec2(-.759,0.),vec2(.51,0.)),
            limb(p,vec2(.061,.649),vec2(.71,0.)));
          float w=clamp(.541*length(fwidth(point)),.017,.27);
          float mark=1.-smoothstep(.127-w,.127+w,d);
          albedo=mix(vec3(.009,.01,.01),albedo*1.18,mark);
          lit=lit&&mark>.018;
        }
        gl_FragColor=signalLight(albedo,lit);
      }`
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
