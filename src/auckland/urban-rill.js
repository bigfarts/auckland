// Shallow reflecting trays and rills. Tray UVs measure lateral distance
// and distance to the next fall. A negative first coordinate marks the
// curved falling sheet, with phase measured along the water's trajectory.
import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'
import {probeOrigin,localReflection} from '../reflections.js'

export function cityRill(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,map:mat.aggregate.map,
    roughness:.117,metalness:.124,envMapIntensity:.194,side:T.DoubleSide})
  m.customProgramCacheKey=()=> 'Shallow civic rill'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather,{reflectedStreet,probeOrigin})
    s.fragmentShader=`
      uniform float weatherTime;
      uniform float rainLevel;
      uniform float nightLevel;
      uniform vec3 sceneGrade;
      uniform samplerCube reflectedStreet;
    `+localReflection+s.fragmentShader.replace('#include <map_fragment>',`
      bool fall=vMapUv.x<-.5;
      float lateral=fall?-1.-vMapUv.x:vMapUv.x;
      float phase=2.*fract(vMapUv.y*.5);
      float height=fall?phase*.158:vMapUv.y;
      vec2 wetUV=vec2(lateral,height);
      float now=mod(weatherTime,312.);
      float flow=now*(fall?.72:.162);
      vec2 axis=fall?vec2(5.31,.835):vec2(2.31,2.491);
      vec2 uvA=wetUV*axis+vec2(.017*now,flow);
      vec2 uvB=wetUV.yx*axis.yx*1.77+vec2(flow*1.42,.086*now);
      float waveA=texture2D(map,uvA).g;
      float waveB=texture2D(map,uvB+.053*waveA).r;
      float pulse=waveA+.573*waveB;
      // Sparse broken rivulets and the air bubbles at each impact
      // are concentrated where the water hits the horizontal lip.
      float impact=1.-smoothstep(.018,.139,abs(height));
      float froth=smoothstep(.34,.58,pulse)*(.175+.711*impact);
      vec3 bed=texture2D(map,wetUV*.693).rgb;
      diffuseColor.rgb*=.578+bed*.67;
      diffuseColor.rgb+=vec3(.196,.227,.213)*froth;
    `).replace('#include <normal_fragment_maps>',`
      // Travelling capillary ripples disturbed by the much shorter
      // wavelets at each inlet. Average them out in the distance.
      float wave=.0037*sin(height*23.377+now*7.171+6.211*pulse)
        +.0028*sin(lateral*14.367+height*32.641+now*9.27+3.91*pulse);
      float filterWave=1.-smoothstep(.064,.286,length(fwidth(wetUV)));
      float bump=(wave+pulse*(.038+.022*impact+.009*rainLevel))*filterWave;
      vec3 ds=dFdx(-vViewPosition),dt=dFdy(-vViewPosition);
      vec3 g=cross(dt,normal),h=cross(normal,ds);
      float det=dot(ds,g);
      vec3 grad=g*dFdx(bump)+h*dFdy(bump);
      normal=normalize(normal-clamp(grad*sign(det)/max(1e-7,abs(det)),vec3(-.461),vec3(.461)));
    `).replace('#include <opaque_fragment>',`
      vec3 n=normalize(transpose(mat3(viewMatrix))*normal);
      vec3 eye=normalize(transpose(mat3(viewMatrix))*vViewPosition);
      float fresnel=.028+.371*pow(max(0.,1.-abs(dot(n,eye))),4.81);
      vec3 ray=reflect(-eye,n);
      vec3 reflected=textureLod(reflectedStreet,streetRay(ray,vViewPosition,.697),.697).rgb;
      float splash=(.019+.071*impact)*smoothstep(.282,.523,pulse);
      outgoingLight=outgoingLight*(1.-fresnel*.54)+min(reflected,vec3(3.))*fresnel;
      outgoingLight+=splash*vec3(.78,.925,1.);
      // One concealed strip at the foot of each set of four falls.
      // The submerged lens is behind the moving sheet. Refract the
      // bright edge and broaden it across the aerated impact zone.
      float dusk=smoothstep(.264,.851,nightLevel);
      bool first=fall&&mod(vMapUv.y,8.)<1.01;
      float drop=.11685*phase*(2.-phase);
      float blur=clamp(fwidth(drop),.002,.067);
      if(first&&dusk>0.){
        float spread=.014+.017*froth+blur;
        float h=abs(drop-.017+wave*1.41);
        float strip=1.-smoothstep(.006,.006+spread,h);
        float trim=smoothstep(.012,.057,min(lateral,2.734-lateral));
        float flux=(.728*strip*.017/spread+.132*impact)*(.793+.364*froth);
        outgoingLight+=vec3(.752,.968,1.)*(trim*dusk*flux)/max(sceneGrade,vec3(.012));
      }
      #include <opaque_fragment>
      if(first&&dusk>0.)gl_FragColor.a=.6171875;
    `)
  }
  return m
}
