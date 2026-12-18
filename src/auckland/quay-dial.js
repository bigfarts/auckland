import * as T from '../../vendor/three/three.module.js'
import {lampExposure} from './architecture-light.js'

// On the historic tower the opal glass is divided by twelve radial
// metalwork motifs and a narrow outer minute track. Evaluate them in
// the plane of each dial so all four hands use Auckland civil time.
const dial=`
  varying vec2 clockPoint;
  float lineCover(float edge,float px){
    return 1.-smoothstep(-px,px,edge);
  }
  float needle(vec2 point,float angle,float lengthM,float width){
    vec2 direction=vec2(sin(angle),cos(angle));
    float x=abs(dot(point,vec2(direction.y,-direction.x)));
    float y=dot(direction,point);
    float leaf=abs(y-lengthM*.72)/lengthM;
    float shaft=mix(width,width*.43,clamp(y/lengthM,0.,1.));
    float extent=max(shaft,width*1.39*(1.-leaf*4.2));
    return max(max(-y,y-lengthM),x-extent);
  }
  float clockMask(vec2 p){
    const float turn=6.28318530718;
    float r=length(p);
    float px=max(.00135,.537*length(fwidth(p)));
    float bearing=atan(p.x,p.y+.00001)/turn;
    float d=(fract(bearing*12.+.5)-.5)*turn/12.;
    vec2 marker=r*vec2(abs(sin(d)),cos(d));
    float spoke=max(marker.x-.029,.533-marker.y);
    float kite=marker.x-.096+.715*abs(marker.y-.735);
    float tick=(abs(fract(bearing*60.+.5)-.5)-.129)*.101;
    float rim=min(abs(r-.537)-.025,abs(r-.876)-.02);
    float metal=min(min(spoke,kite),min(rim,max(.871-r,tick)));
    metal=min(metal,.964-r);
    float ink=lineCover(metal,px);
    // The minute track is smaller than a pixel from the far quays.
    ink=mix(ink,.312,smoothstep(.049,.126,px));
    float hour=needle(p,turn*localHours/12.,.462,.049);
    float minute=needle(p,turn*localHours,.786,.031);
    float hands=lineCover(min(r-.074,min(hour,minute)),px);
    return max(hands,ink);
  }
`

export function ferryDial(){
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  mat.customProgramCacheKey=()=> 'Quay Street opal clock'
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 clockPoint;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nclockPoint=uv;')
    s.fragmentShader=lampExposure+dial+s.fragmentShader.replace('#include <opaque_fragment>',`
      float iron=clockMask(clockPoint);
      vec3 glass=outgoingLight+luminous(vec3(.784,.88,.941));
      outgoingLight=mix(glass,outgoingLight*vec3(.016,.029,.035),iron);
      #include <opaque_fragment>
      if(nightLevel>.024&&iron<.5)gl_FragColor.a=.625;
    `)
  }
  return mat
}
