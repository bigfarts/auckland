// The four dials have an opal outer minute band and a twelve-spoke
// inner ring with a diamond at each hour. The two enamel hands use
// Auckland local time, including when viewed from the skyline.
import * as T from '../../vendor/three/three.module.js'
import {lampExposure} from './architecture-light.js'

export const oldArtsDial=`
  float clockNeedle(vec2 p,float phase,float extent,float width){
    vec2 d=vec2(sin(phase),cos(phase));
    float t=dot(d,p),a=abs(dot(p,vec2(d.y,-d.x)));
    float spear=max(0.,1.-abs(t/extent-.683)*5.3);
    float shaft=width*(1.-.516*clamp(t/extent,0.,1.)+.914*spear);
    return max(a-shaft,max(-t-.136,t-extent));
  }
  vec3 opalClock(vec2 p,vec3 light){
    const float tau=6.28318531;
    float time=localHours*tau;
    float minute=clockNeedle(p,time,.867,.032);
    float hour=clockNeedle(p,time/12.,.574,.048);
    float r=length(p);
    float px=max(.0015,.457*length(fwidth(p)));
    float a=atan(p.x,p.y+.00001)/tau;
    float phi=(fract(a*12.+.5)-.5)*tau/12.;
    vec2 dial=r*vec2(abs(sin(phi)),cos(phi));
    float stroke=min(min(min(minute,hour),r-.081),abs(r-.549)-.017);
    float marker=max(dial.x-.019,max(.542-dial.y,dial.y-.931));
    float diamond=dial.x*.931+abs(dial.y-.724)*.64-.061;
    stroke=min(min(stroke,marker),diamond);
    float tick=abs(fract(a*60.+.5)-.5)*.093;
    float bar=abs(r-.896)-.055;
    stroke=min(stroke,max(tick-.012,bar));
    stroke=min(stroke,min(abs(r-.852)-.012,r>.956?-.018:.019));
    float coverage=1.-smoothstep(-px,px,stroke);
    float rods=.161+.219*smoothstep(.777,1.,r);
    coverage=mix(coverage,rods,smoothstep(.041,.163,px));
    vec3 opal=light*vec3(.864,.926,.994)+luminous(vec3(.398,.53,.676));
    vec3 face=mix(opal,light*vec3(.021,.024,.032),coverage);
    return mix(face,light*.122,smoothstep(.967-px,1.+px,r));
  }
`

export function clockMaterials(mat){
  const face=mat.oldArtsDial=new T.MeshLambertMaterial({vertexColors:true})
  face.customProgramCacheKey=()=> 'Lippincott clock'
  face.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 dialUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ndialUV=uv*2.-1.;')
    s.fragmentShader='varying vec2 dialUV;\n'+lampExposure+oldArtsDial+s.fragmentShader.replace('#include <opaque_fragment>',`
      if(dot(dialUV,dialUV)>1.013)discard;
      outgoingLight=opalClock(dialUV,outgoingLight);
      #include <opaque_fragment>
      if(nightLevel>.021)gl_FragColor.a=.625;
    `)
  }
}
