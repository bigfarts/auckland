// Shallow reflecting trays and rills. Metric UVs run across and then
// upstream. The upright falls use the same flowing basalt as Maungawhau.
import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'
import {probeOrigin,localReflection} from '../reflections.js'

export function cityRill(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,map:mat.aggregate.map,
    roughness:.137,metalness:.157,envMapIntensity:.526,side:T.DoubleSide})
  m.customProgramCacheKey=()=> 'Shallow civic rill'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather,{reflectedStreet,probeOrigin})
    s.fragmentShader=`
      uniform float weatherTime;
      uniform float rainLevel;
      uniform samplerCube reflectedStreet;
    `+localReflection+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 wetUV=vMapUv;
      float now=mod(weatherTime,312.);
      vec3 bed=texture2D(map,wetUV*.653).rgb;
      diffuseColor.rgb*=.766+bed*.68;
    `).replace('#include <normal_fragment_maps>',`
      // Travelling capillary ripples disturbed by the much shorter
      // wavelets at each inlet. Average them out in the distance.
      vec2 a=wetUV*vec2(1.117,.443)+now*vec2(.012,.236);
      vec2 b=wetUV.yx*vec2(.632,1.597)+now*vec2(.329,-.041);
      float ripple=texture2D(map,a).g+.573*texture2D(map,b).r;
      float wave=.0027*sin(wetUV.y*18.317+now*7.171+4.211*ripple)
        +.0021*sin(wetUV.x*9.117+wetUV.y*29.641+now*9.27+2.91*ripple);
      float filterWave=1.-smoothstep(.032,.216,length(fwidth(wetUV)));
      float bump=(wave+ripple*(.022+.009*rainLevel))*filterWave;
      vec3 ds=dFdx(-vViewPosition),dt=dFdy(-vViewPosition);
      vec3 g=cross(dt,normal),h=cross(normal,ds);
      float det=dot(ds,g);
      vec3 grad=g*dFdx(bump)+h*dFdy(bump);
      normal=normalize(normal-clamp(grad*sign(det)/max(1e-7,abs(det)),vec3(-.237),vec3(.237)));
    `).replace('#include <opaque_fragment>',`
      vec3 n=normalize(transpose(mat3(viewMatrix))*normal);
      vec3 eye=normalize(transpose(mat3(viewMatrix))*vViewPosition);
      float fresnel=.029+.79*pow(1.-abs(dot(n,eye)),4.81);
      vec3 ray=reflect(-eye,n);
      vec3 reflected=textureLod(reflectedStreet,streetRay(ray,vViewPosition,1.32),1.32).rgb;
      outgoingLight=outgoingLight*(1.-fresnel*.54)+min(reflected,vec3(4.))*fresnel;
      #include <opaque_fragment>
    `)
  }
  return m
}
