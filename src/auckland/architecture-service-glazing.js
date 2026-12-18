import * as T from '../../vendor/three/three.module.js'
import {probeOrigin} from '../reflections.js'
import {reflectedStreet} from '../materials.js'
import {lampExposure} from './architecture-light.js'
import {glint} from './architecture-panes.js'

// One opaque scattering layer for diffusing horticultural glazing. A
// second, offset layer carries the shadows of the inner frame and the
// screened nursery rows. Keeping depth allows the rain, fog and contact
// shadow passes to use the actual envelope instead of the ground behind.
const skin=`
  bool cover=growUV.y>-.047,slider=growUV.y< -20.;
  vec2 p=cover?growUV:vec2(growUV.x*(slider?1.47:1.096),(-growUV.y-(slider?24.:9.))*.758);
  vec2 seed=floor(p);
  float panel=fract(sin(dot(seed,vec2(27.238,43.126)))*3716.8917);
  vec2 fw=max(vec2(.00017),fwidth(p));
  vec2 cent=fract(p)-.5;
  vec2 inset=.5-abs(cent);
  vec2 barWidth=cover?vec2(.011,.007):vec2(.016,.018);
  vec2 bars=(1.-smoothstep(barWidth*.34,barWidth+fw*.77,inset))*min(vec2(1.),barWidth*2.31/fw);
  float seal=max(bars.x,bars.y);
  float detail=1.-smoothstep(.046,.37,max(fw.x,fw.y));

  vec3 N=normalize(transpose(mat3(viewMatrix))*normal);
  vec3 V=normalize(transpose(mat3(viewMatrix))*vViewPosition);
  float cosine=clamp(abs(dot(N,V)),.001,1.);
  vec3 ray=reflect(-V,N);
  vec3 sideways=normalize(cross(N,vec3(.004,1.,.009)));
  float bow=cent.x*(.014*cent.y-.0087)+.0019*sin(36.29*p.x);
  ray=normalize(ray+sideways*(bow+.0053*(panel-.5))*detail);
  vec3 mirror=min(paneReflection(ray,.025-.011*wetness,vViewPosition),vec3(3.2));

  vec2 skew=vec2(dot(V,sideways),dot(V,cross(N,sideways)))/(.37+cosine);
  vec2 second=p+skew*.927;
  float diagonal=abs(fract(second.x*.304+second.y*.441)-.5);
  float support=(1.-smoothstep(.006,.043,diagonal))*detail;
  float screen=clamp(.5-.173*cos(second.x*2.41)-.071*sin(7.5*second.y+sin(4.12*second.x)),0.,1.);
  float leaf=(1.-smoothstep(.366,1.611,-growUV.y-9.-skew.y*.713))*screen;
  if(cover||slider)leaf=0.;
  float age=(.915+.105*panel)*mix(.806,1.,smoothstep(0.,.051,inset.x));
  float flute=sin(2.*3.14159265*(p.x*29.8+sin(.433*p.y)*.104))*(1.-smoothstep(.004,.025,fw.x));
  vec3 scatter=outgoingLight*(.758-.369*leaf+.048*flute)
    +diffuseColor.rgb*(.143+.151*screen+(.082*leaf));
  scatter*=mix(vec3(1.),vec3(.536,.746,.513),leaf);
  scatter*=mix(1.,age-.144*support,detail);
  vec3 sheen=mirror*vec3(.855,.954,1.013);
  float passage=(cover?.267:.178)+(.63*fresnelPower(cosine)+wetness*.036);
  outgoingLight=mix(scatter,sheen,passage);
  outgoingLight+=sunnyPane(ray,cosine,.776,1.-seal)*.206;
  vec3 joint=outgoingLight*.434+diffuseColor.rgb*.156;
  outgoingLight=mix(outgoingLight,joint,seal*.834);
  #include <opaque_fragment>
`
export function greenhouseMaterial(mat){
  const m=mat.growPane=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.customProgramCacheKey=()=> 'Horticultural glazing'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather,{probeOrigin,reflectedStreet})
    const uv='varying vec2 growUV;\n'
    s.vertexShader=uv+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngrowUV=uv;')
    s.fragmentShader=uv+'uniform samplerCube reflectedStreet;\n'+lampExposure+glint+
      s.fragmentShader.replace('#include <opaque_fragment>',skin)
  }
}
