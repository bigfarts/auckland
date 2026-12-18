// Closed outdoor basins. Coordinates are metres on the water plane.
// The submerged pattern is evaluated at the refracted floor hit. This
// preserves its parallax at eye height without a second scene render.
import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'
import {probeOrigin,localReflection} from '../reflections.js'

// Individual chips share a continuous world-scale grout grid even
// where the shaped pieces of the mosaic change colour.
export function civicMosaic(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,map:mat.plaster.map,
    roughness:.604,side:T.DoubleSide,bumpMap:mat.plaster.map,bumpScale:.0017})
  m.customProgramCacheKey=()=> 'Small-format civic mosaic'
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      vec2 pTile=vMapUv*41.67;
      vec2 widthTile=max(.001*vec2(1.),fwidth(pTile));
      float amount=1.-smoothstep(.33,1.317,max(widthTile.x,widthTile.y));
      vec2 joint=abs(fract(pTile)-.5);
      vec2 side=smoothstep(.451-.47*widthTile,.451+.47*widthTile,joint);
      vec2 key=floor(pTile);
      float value=fract(dot(fract(key*vec2(.22621,.15647)),vec2(27.313,53.112)));
      vec3 mineral=texture2D(map,vMapUv*.717).rgb;
      diffuseColor.rgb*=clamp(.833+mineral*.431,.711,1.103);
      diffuseColor.rgb*=1.+amount*.353*(value-.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.251,.256,.231),
        amount*.388*max(side.x,side.y));
    `)
  }
  return m
}

export function cityPool(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,map:mat.aggregate.map,
    roughness:.186,metalness:0,envMapIntensity:.128})
  m.customProgramCacheKey=()=> 'Outdoor pool'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather,{reflectedStreet,probeOrigin})
    // Decode lane phase before interpolation, so the fractional part
    // stays accurate even for a metre-wide pixel of a distant pool.
    s.vertexShader='varying vec4 poolField;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float marks=uv.x< -200.?floor((uv.y+16.)/32.):0.;
      poolField=vec4(position.xz,uv.y-32.*marks,marks);
    `)
    s.fragmentShader=`
      varying vec4 poolField;
      uniform vec3 sunVector;
      uniform float nightLevel;
      uniform float weatherTime;
      uniform float rainLevel;
      uniform vec2 windVector;
      uniform samplerCube reflectedStreet;
      // Two perpendicular strokes form each tiled T. Filtering uses the
      // undistorted footprint so highlights won't erase the lane lines.
      float poolStroke(float x,float radius,float delta){
        float blur=clamp(.57*delta,.002,.52);
        return (1.-smoothstep(max(0.,radius-blur),radius+blur,abs(x)))*
          min(1.,radius/max(.01,blur));
      }
      float lanes(vec2 p,vec2 blur,float pitch,float count,float span){
        float y=clamp(floor(.5+p.y/pitch),0.,count-1.)*pitch;
        float cap=abs(p.x)-span;
        float line=poolStroke(p.y-y,.124,blur.y)*(1.-smoothstep(-.02,.08+blur.x,cap));
        float bar=poolStroke(cap,.097,blur.x)*poolStroke(p.y-y,.486,blur.y);
        return max(line,bar);
      }
    `+localReflection+s.fragmentShader.replace('#include <map_fragment>',`
      // Preserve the two UV islands of the detailed baths. The mapped
      // neighbourhood basins have their own wall distance and stripe data.
      bool surveyed=vMapUv.x< -200.;
      bool laps=vMapUv.x>0.;
      vec2 p=surveyed?poolField.xy:vMapUv+vec2(laps?0.:96.,0.);
      float shore=surveyed?max(0.,-256.-vMapUv.x):3.;
      vec2 footprint=fwidth(p);
      float areaWidth=max(footprint.x,footprint.y);
      float detail=1.-smoothstep(.071,.549,areaWidth);
      float time=mod(weatherTime,600.);
      float wind=clamp(.071*length(windVector),0.,1.);
      vec2 uvA=p*vec2(.396,.712)+time*vec2(.053,.166);
      vec2 uvB=p.yx*vec2(.42,.252)+time*vec2(-.115,.063);
      vec2 nA=texture2D(map,uvA).rg;
      vec2 nB=texture2D(map,uvB+.021*nA).gr;
      float a=dot(vec2(3.227,9.74),p)+time*2.419+1.6*nA.r;
      float b=dot(vec2(7.106,-4.55),p)-time*3.041+1.4*nB.g;
      float c=dot(vec2(-13.13,17.77),p)+time*4.654;
      vec2 ripple=vec2(.014*sin(a)+.009*sin(b),.012*cos(a)+.019*cos(b));
      ripple+=detail*(.009*vec2(sin(c),cos(c))+(nA-nB)*(.119+.132*rainLevel));
      ripple*=(.83+.59*wind)*(.13+.87*detail);

      // Solve the floor intersection in plane metres. The screen
      // derivative of distance to the coping gives the local wall normal.
      vec3 dp=dFdx(-vViewPosition),dq=dFdy(-vViewPosition);
      vec2 du=dFdx(p),dv=dFdy(p);
      float jac=du.x*dv.y-du.y*dv.x;
      float orientation=sign(jac);
      vec3 axisA=normalize(dp*dv.y-dq*du.y)*orientation;
      vec3 axisB=normalize(dq*du.x-dp*dv.x)*orientation;
      vec3 baseNormal=normalize(cross(axisB,axisA));
      vec3 poolNormal=normalize(baseNormal+axisA*ripple.x+axisB*ripple.y);
      vec3 rayIn=refract(-normalize(vViewPosition),poolNormal,.7504);
      float through=max(.527,-dot(rayIn,baseNormal));
      // Generic depths are optical path estimates, not surveyed floors.
      float depth=surveyed?mix(.92,1.27,step(.5,poolField.w)):
        (laps?mix(1.397,2.267,smoothstep(14.,58.,p.x)):.673);
      vec2 travel=depth*vec2(dot(rayIn,axisA),dot(rayIn,axisB))/through;
      mat2 gradient=mat2(dv.y,-dv.x,-du.y,du.x)*(orientation/max(.000000001,abs(jac)));
      vec2 inward=gradient*vec2(dFdx(shore),dFdy(shore));
      inward/=max(1.,length(inward));
      float toward=max(0.,-dot(inward,travel));
      float blur=clamp(.58*areaWidth,.012,.22);
      float wall=smoothstep(-blur,blur,toward-shore)*smoothstep(0.,blur,toward);
      float reach=clamp(shore/max(.001,toward),0.,1.);
      vec2 hit=p+travel*reach;
      // The lining turns down the lip. Its colour and optical thickness
      // depend on where the refracted ray first meets a wall or the floor.
      vec2 lining=mix(hit,vec2(dot(hit,vec2(inward.y,-inward.x)),depth*reach),wall);
      vec2 grout=abs(fract(lining*3.333)-.5);
      float seam=max(poolStroke(grout.x,.014,3.333*footprint.x),
        poolStroke(grout.y,.014,3.333*footprint.y));
      float mark=0.;
      vec2 stripes=gradient*vec2(dFdx(poolField.z),dFdy(poolField.z));
      if(laps){
        mark=lanes(hit-vec2(34.542,27.065),footprint,2.621,7.,26.713);
        mark=max(mark,lanes(hit-vec2(50.905,19.29),footprint,2.219,2.,10.44));
      }else if(poolField.w>.5){
        float phase=poolField.z+dot(stripes,travel);
        float line=floor(phase+.5);
        float bit=mod(floor((poolField.w+.5)*exp2(-clamp(line,0.,12.))),2.);
        if(line>=0.&&line<=12.)mark=bit*(1.-wall)*smoothstep(.19,.69,shore)
          *poolStroke((phase-line)/max(.24,length(stripes)),.112,areaWidth);
      }
      diffuseColor.rgb*=mix(vec3(1.),surveyed?vec3(.197,.318,.405):vec3(.089,.153,.213),mark);
      vec3 transmission=exp(-vec3(.433,.258,.207)*(depth*reach/through));
      diffuseColor.rgb*=.864*transmission+vec3(.077,.094,.106);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.28,.46,.59),wall);
      diffuseColor.rgb*=.71+.29*smoothstep(.0,.48+blur,shore);
      diffuseColor.rgb*=.972+.035*seam+.047*(nA.r+nB.g);

      // Project sunlight back through the water. Occlude it at the
      // coping and focus it into narrow ridges on the submerged lining.
      vec3 beam=refract(-mat3(viewMatrix)*sunVector,baseNormal,.7504);
      vec2 entry=depth*reach*vec2(dot(beam,axisA),dot(beam,axisB))/max(.527,-dot(beam,baseNormal));
      float openSun=smoothstep(-blur,.18+blur,shore+dot(inward,hit-p-entry));
      vec2 wave=hit-entry+vec2(sin(b*.287),cos(a*.287))*.079;
      float lens=abs(.57*sin(dot(wave,vec2(9.441,5.681))+time*1.84)
        +.43*cos(dot(wave,vec2(4.671,-10.591))-time*2.18)+.11*sin(c));
      float focus=1.-smoothstep(.033,.151+depth*.028,lens);
      float solar=smoothstep(.045,.26,sunVector.y)*(1.-nightLevel);
      float glint=(focus-.20)*.58*detail*(1.-.88*rainLevel);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=.142+.043*wind+.081*rainLevel+.066*(1.-detail);
    `).replace('#include <normal_fragment_maps>',`
      normal=poolNormal;
    `).replace('#include <opaque_fragment>',`
      outgoingLight+=reflectedLight.directDiffuse*solar*(openSun*glint-.78*(1.-openSun));
      vec3 viewRay=normalize(vViewPosition);
      vec3 reflected=normalize(transpose(mat3(viewMatrix))*reflect(-viewRay,normal));
      float poolMip=.53+.78*wind+1.19*rainLevel+.86*(1.-detail);
      vec3 env=textureLod(reflectedStreet,streetRay(reflected,vViewPosition,poolMip),poolMip).rgb;
      float cosI=clamp(dot(normal,viewRay),0.,1.);
      float cosT=sqrt(.437+.563*cosI*cosI);
      float parallel=(1.333*cosI-cosT)/(1.333*cosI+cosT);
      float perpendicular=(cosI-1.333*cosT)/(cosI+1.333*cosT);
      float f=.5*(parallel*parallel+perpendicular*perpendicular);
      outgoingLight=outgoingLight*(1.-f*.953)+min(env,vec3(3.798))*f;
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      if(peak>2.681)outgoingLight*=(2.681+1.35*(1.-exp(-.74*(peak-2.681))))/peak;
      #include <opaque_fragment>
    `)
  }
  return m
}
