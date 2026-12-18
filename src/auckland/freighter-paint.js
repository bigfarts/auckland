import * as T from '../../vendor/three/three.module.js'
import {lampExposure} from './architecture-light.js'
import {glint} from './architecture-panes.js'
import {probeOrigin} from '../reflections.js'
import {reflectedStreet} from '../materials.js'

// The plating and pilothouse glazing share one draw. The first six UV
// bands are hull and transom measurements in metres. Band six contains
// the window reveals and their occupancy. Keep the maritime markings on
// the shell so they follow the curvature rather than hovering beside it.
export function shipFinish(view){
  const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:28,specular:0x272e31})
  mat.customProgramCacheKey=()=> 'Weathered hull and pilothouse'
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,view.weather,{reflectedStreet,probeOrigin})
    const varying='varying vec2 plateUV;\n'
    s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      plateUV=uv;
    `)
    s.fragmentShader=varying+'uniform samplerCube reflectedStreet;\n'+lampExposure+glint+`
      float hullRandom(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1537,.1441,.1742));
        v+=dot(v,v.yzx+23.67);
        return fract((v.x+v.z)*v.y);
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float band=floor(plateUV.x/256.+.5);
      vec2 st=plateUV-vec2(256.*band,0.);
      float width=max(.0001,length(fwidth(st)));
      float nearPlate=1.-smoothstep(.057,.212,width);
      bool windowBand=band>5.5;
      if(!windowBand){
        float deckNumber=mod(band,3.);
        float freeboard=deckNumber<.5?9.84:deckNumber<1.5?9.16:8.46;
        float x=st.x,y=st.y;
        float lift=freeboard-y;
        vec2 sheet=st/vec2(10.628,2.367);
        sheet.x+=floor(sheet.y)*.377;
        vec2 seam=abs(fract(sheet+.5)-.5)*vec2(10.628,2.367);
        float weld=1.-smoothstep(.006,.024+width,min(seam.x,seam.y));
        float lot=hullRandom(floor(sheet));
        float scale=sin(x*.671+1.66*sin(x*.327+y*.146)+.19*y);
        float roll=.991+.046*scale+.119*(lot-.5);
        float leak=.5+.5*sin(x*4.77+.367*sin(x*12.834)+56.3*band);
        float drip=pow(leak,7.)+.366*pow(.5+.5*sin(34.3*x),6.);
        float streak=drip*exp(-abs(lift-.79)*.596);
        float run=.5+.5*sin(x*1.52+.679*scale)*sin(x*.723+1.561);
        float oxide=smoothstep(.426,.99,streak+run*.274+weld*.206);
        float grit=hullRandom(floor(st*183.37));
        float salt=hullRandom(floor(st*51.17));
        vec3 tint=diffuseColor.rgb*roll*(1.-.344*weld*nearPlate);
        tint*=.951+.137*nearPlate*(grit-.43)+.132*run;
        tint=mix(tint,vec3(.119,.041,.018),oxide*(.499+.403*salt));
        float wet=1.-smoothstep(.223,.726+.307*leak,y);
        float boot=1.-smoothstep(.03,.154+width,abs(y-1.207-.057*scale));
        tint*=1.-.478*wet-.276*boot;
        if(band<2.5){
          // Painted load line, ring and scale. The band beneath the
          // paint remains darker at splash height even at low tide.
          vec2 centre=vec2(x-1.621,y-2.294);
          float ring=1.-smoothstep(.015,.027+width,abs(length(centre)-.385));
          float bar=step(abs(centre.x),.763)*(1.-smoothstep(.013,.032+width,abs(centre.y)));
          float draught=abs(x-(x<0.?-67.215:62.377));
          float tick=abs(fract(y*5.)-.5)*.2;
          float major=abs(fract(y)-.5);
          float mask=step(draught,.117+.111*step(major,.136))*step(.36,y)*step(y,4.46);
          float scaleMark=mask*(1.-smoothstep(.015,.023+width,tick));
          float paintMark=clamp(max(max(ring,bar),scaleMark),0.,1.);
          tint=mix(tint,vec3(.584,.588,.543),paintMark*(.437+.466*nearPlate));
        }
        diffuseColor.rgb=tint;
      }
    `).replace('#include <opaque_fragment>',`
      if(windowBand){
        vec3 eye=normalize(vViewPosition);
        float rim=pow(clamp(1.-abs(dot(eye,normal)),0.,1.),3.4);
        vec3 ray=transpose(mat3(viewMatrix))*reflect(-eye,normal);
        vec3 capture=min(vec3(3.),paneReflection(ray,.011,vViewPosition));
        float id=floor(st.x*.5);
        vec2 p=vec2(st.x-id*2.,st.y);
        float inset=smoothstep(.008,.078,min(min(p.x,1.-p.x),min(p.y,1.-p.y)));
        float lit=hullRandom(vec2(id,13.17));
        float patrol=1.-step(14.,id);
        float hour=mod(localHours+20.,24.)+4.;
        float use=1.-smoothstep(21.5,26.54,hour);
        float cabin=step(lit,.174+.471*use);
        vec3 lights=mix(vec3(.141,.082,.039)*cabin,vec3(.029,.057,.072)*(.6+.46*lit),patrol);
        outgoingLight=outgoingLight*.354+capture*vec3(.77,.936,1.)*(.177+.533*rim);
        outgoingLight+=luminous(lights*inset);
      }
      #include <opaque_fragment>
    `)
  }
  return mat
}
