import * as T from '../../vendor/three/three.module.js'
import {depthGLSL} from '../resolve.js'
import {FullScreenQuad} from '../../vendor/three/Pass.js'

// Measure the visible area of the solar disc, in screen space, once.
// This is shared by every pixel and by all tiles of a still. Sampling
// the depth buffer at the light also lets leaves and cables mask glare.
export function solarAperture(renderer,uniforms){
  const meter=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const axis=new T.Vector3()
  const sun={value:axis}
  const edge={value:new T.Vector2()}
  const pass=new FullScreenQuad(new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{depth:uniforms.depth,weatherSky:uniforms.weatherSky,sunVector:uniforms.sunVector,
      clip:uniforms.clip,solarScale:uniforms.solarScale,sun,edge},
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      ${depthGLSL}
      uniform highp sampler2D depth;
      uniform sampler2D weatherSky;
      uniform vec3 sunVector,sun;
      uniform float solarScale;
      uniform vec2 edge,clip;
      void main(){
        vec2 pos=.5+edge*sun.xy/max(.01,-sun.z);
        vec2 rad=.00465305*solarScale*edge*(1.+sun.xy*sun.xy)/max(.01,-sun.z);
        vec2 gap=max(abs(pos-.5)-.5,vec2(0.));
        float d=length(gap/edge);
        float visible=0.;
        float light=0.;
        vec2 delta=vec2(1.,0.);
        vec2 angular=vec2(.5+atan(sunVector.z,sunVector.x)*.159154943,
                          .5+asin(clamp(sunVector.y,-1.,1.))*.318309886);
        float coronal=0.;
        for(int i=0;i<32;i++){
          vec2 v=delta*sqrt((float(i)+.5)/32.);
          delta=mat2(-.737369,.67549,-.67549,-.737369)*delta;
          vec2 point=pos+rad*v;
          // If the sun is just outside the view, interpolate towards
          // the unoccluded case a few degrees away from the lens.
          float k=texture2D(depth,point).r;
          float z=viewDistanceAt(k,clip);
          float clear=mix(smoothstep(clip.y*.94,clip.y*.999,z),.79,smoothstep(.0,.079,d));
          float transmission=textureLod(weatherSky,angular+v*vec2(.00074,.00148),0.).a;
          visible+=clear;
          light+=clear*transmission;
          coronal+=transmission;
        }
        gl_FragColor=vec4(light,visible,coronal,32.)*(1./32.);
      }`
  }))
  uniforms.sunMeter={value:meter.texture}
  return camera=>{
    if(!uniforms.weatherMode.value||uniforms.sunVector.value.y<-.071)return
    axis.copy(uniforms.sunVector.value).transformDirection(camera.matrixWorldInverse)
    const m=camera.projectionMatrix.elements
    edge.value.set(m[0]*.5,m[5]*.5)
    const prev=renderer.getRenderTarget()
    renderer.setRenderTarget(meter)
    pass.render(renderer)
    renderer.setRenderTarget(prev)
  }
}

export const sunlightGlare=`
uniform sampler2D sunMeter;
// The near-axis part of forward scattering keeps its very long tail.
// Normalize the phase at the centre so the response is independent
// of the field of view. The broad halo is airborne, so it can remain
// on a distant skyline even if the solar disc slips behind a building.
float forwardLobe(float radius,float halfAngle){
  float f=halfAngle*halfAngle;
  float t=f/(radius+f);
  return t*sqrt(t);
}
vec3 veilingLight(vec3 ray,float path){
  vec3 world=mat3(eyeToWorld)*vec3(ray.xy,-ray.z);
  float angle=max(0.,2.-2.*dot(world,sunVector));
  if(angle>1.5||sunVector.y<-.068)return vec3(0.);
  vec3 coverage=textureLod(sunMeter,vec2(.5),0.).rgb;
  float low=1.-smoothstep(.025,.218,sunVector.y);
  float sunUp=smoothstep(-.008,.009,sunVector.y);
  float fog=1.-smoothstep(.000086,.0031,mistDensity);
  float transmittance=(1.-smoothstep(.519,.995,cloudCover)*.978)*fog;
  float twilight=smoothstep(-.066,.017,sunVector.y);
  vec3 beam=mix(vec3(1.,.961,.887),vec3(1.,.424,.036),low);
  float corona=forwardLobe(angle,.0813);
  float nearDisc=forwardLobe(angle,.0176);
  float broad=forwardLobe(angle,.297);
  float optics=coverage.r*sunUp*(nearDisc*6.71+corona*(.351+low*.413)+broad*.022);
  // Optics remain subtle at noon. A low sun illuminates a deep column
  // of maritime aerosol, strongly coloured by the long horizontal path.
  float column=1.-exp(-path*.000813);
  float level=1./(1.+54.*world.y*world.y);
  float medium=column*level*mix(.19,1.,coverage.b)*twilight*low*(broad*.599+corona*.861);
  return beam*(solarScale*solarScale)*(optics+medium)*transmittance*(1.-smoothstep(1.04,1.5,angle));
}
`
