// The vertex stage unwraps the metric arc carried on the public edge.
// Other meshes in this batch (station structures, bridge abutments and
// driveways) still use their ordinary two-dimensional texture coordinates.
import {stripBase,stripScale} from './streetscape-kerb-section.js'

export function kerbMaterial(path,aggregate){
  const material=path.clone()
  material.customProgramCacheKey=()=> 'Auckland concrete and bluestone kerbs'
  material.onBeforeCompile=s=>{
    s.uniforms.kerbAggregate={value:aggregate.map}
    const field='varying vec3 kerbSection;\n'
    s.vertexShader=field+s.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      kerbSection=vec3(.0);
      if(uv.y>${stripBase}.){
        float section=(uv.y-${stripBase}.)/${stripScale}.;
        float kind=floor(section);
        float along=uv.x,around=section-kind;
        kerbSection=vec3(along,around,kind);
        float pitch=kind==2. ? .914 : 2.94;
        vec2 developed=mat2(.781,.6245,-.6245,.781)*vec2(along*pitch,around)/2.8;
        // A little drift across the source scan avoids repeatedly
        // exposing exactly the same crop on every long straight run.
        developed.y+=along*.049+kind*.213;
        vMapUv=developed;
        #ifdef USE_NORMALMAP
          vNormalMapUv=developed;
        #endif
      }
    `)
    s.fragmentShader=field+'uniform sampler2D kerbAggregate;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float kerbBevel=0.;
      float reliefMix=1.;
      float sampleSpan=fwidth(kerbSection.x);
      if(kerbSection.z>.5){
        float stone=1.-step(.5,abs(kerbSection.z-2.));
        float gutter=step(2.5,kerbSection.z);
        float pitch=mix(2.94,.914,stone);
        float along=kerbSection.x;
        float around=kerbSection.y;
        float span=max(.0001,sampleSpan*pitch);
        float closeUp=1.-smoothstep(.025,.173,span);
        // One irregular length adjustment per joint. Both adjacent
        // stones read the same end point over the full top and face.
        float phase=fract(floor(along+.5)*.387239);
        float offset=.121*(fract(phase*(1.+phase)*11.79)-.5)*stone;
        float section=floor(along-offset/pitch);
        vec2 h=fract(vec2(section)*vec2(.1031,.1387)+vec2(.17,.91));
        h=fract((h.x+h.y)*vec2(17.17,41.31)*h.yx);
        float stoneWear=.684+.612*h.x;
        vec3 poured=vec3(.875,.883,.891)*(.95+.108*h.y);
        vec3 basalt=vec3(.294,.327,.353)*stoneWear;
        vec3 body=mix(poured,basalt,stone);
        // Fade differences in individual blocks before the joint
        // period drops below a pixel. Keep the gutter in concrete.
        vec3 average=mix(vec3(.88),vec3(.295,.325,.35),stone);
        body=mix(body,average,smoothstep(.18,.74,sampleSpan));
        float toe=(1.-smoothstep(.06,.179,around))*(1.-gutter);
        float seam=1.-smoothstep(.006,.057,min(abs(around-.021),abs(around-.224)));
        float silt=gutter*(.096+.307*seam);
        vec3 damp=mix(vec3(1.),vec3(.76,.74,.673),silt);
        body*=damp*(1.-toe*.212-silt);
        reliefMix=1.-.572*stone;
        if(closeUp>.0){
          // The top arris takes wheel scuffs, while the two re-entrant
          // corners in the gutter retain the most sediment and lichen.
          vec2 uv=vec2(along*pitch,around);
          vec3 grain=texture2D(kerbAggregate,uv*vec2(.892,1.76)).rgb;
          float chip=clamp(3.49*grain.g-.693,-.486,.781);
          float stain=texture2D(map,vec2(.194,.785)*uv).g;
          float aged=1.-smoothstep(.042,.167,stain+.027*chip);
          float seep=smoothstep(.473,.965,aged+.141*seam+.089*h.y);
          float moss=clamp(seep*(.179*stone+.161+.55*gutter+.19*toe),.0,1.);
          // The inner lip retains fine dark deposits. Let oxidation
          // and aggregate break up the edge over several concrete bays.
          float strip=texture2D(map,vec2(uv.x*.032+1.872,uv.y*.21+.574)).g;
          float film=smoothstep(.079,.171,strip+.036*chip);
          float streak=gutter*(1.-smoothstep(.012,.096,.224-around+.013*chip));
          float deposit=(.49+.54*film)*(.534*streak+.351*toe+.192*gutter*seep);
          body*=mix(vec3(1.),vec3(.428,.377,.318),deposit*closeUp);
          body*=1.+.166*(film-.545)*closeUp;
          reliefMix+=gutter*closeUp*.127;
          body*=1.+chip*(.253+.314*stone)*closeUp;
          body*=mix(vec3(1.),vec3(.681,.728,.529),moss*closeUp);
          // A recessed saw cut in concrete. Squared stone blocks have
          // a nearly flush 20 mm mortar joint visible across lip and face.
          float edge=(fract(along+.5)-.5)*pitch;
          edge-=offset;
          float rough=chip*mix(.0017,.0052,stone);
          float d=abs(edge+rough);
          float radius=mix(.0031,.0101,stone);
          float aa=span*.54+.00047;
          float coverage=(1.-smoothstep(radius-aa,radius+aa,d))*min(1.,2.3*radius/aa);
          float bevel=1.-smoothstep(.0,.0029+aa,abs(d-radius));
          float wear=smoothstep(.0,.005,.006-abs(around-.194)+.006*chip);
          body*=1.+wear*stone*.18*closeUp;
          body*=1.-.196*bevel*closeUp*min(1.,.012/aa);
          vec3 join=mix(body*.317,vec3(.579,.559,.513),stone);
          body=mix(body,join,coverage*closeUp);
          kerbBevel=sign(edge)*bevel*closeUp*min(1.,.005/aa)*mix(-.254,.223,stone);
        }
        diffuseColor.rgb*=body;
      }
    `).replace('#include <normal_fragment_maps>',`
      vec3 kerbBaseNormal=normal;
      #include <normal_fragment_maps>
      normal=normalize(mix(kerbBaseNormal,normal,reliefMix));
      vec2 ramp=vec2(dFdx(kerbSection.x),dFdy(kerbSection.x));
      vec3 axis=-(dFdx(vViewPosition)*ramp.x+dFdy(vViewPosition)*ramp.y);
      normal=normalize(normal+axis*(kerbBevel*inversesqrt(max(1.e-17,dot(axis,axis)))));
    `)
  }
  return material
}
