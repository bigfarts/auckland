import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'
import {probeOrigin,localReflection} from '../reflections.js'
import {rainPanes} from './rain-glass.js'
import {skyLobe,lampExposure} from './architecture-light.js'
import {greenPath} from './airport-plan.js'

const transfer='varying vec2 terminalUV;\n'
function project(shader){
  shader.vertexShader=transfer+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nterminalUV=uv;')
  shader.fragmentShader=transfer+shader.fragmentShader
}

// Real sight lines through the terminal curtain and moving sky in the
// outer leaf. The projected probe resolves pavement, canopy and tree
// silhouettes while etched strips remain in physical pane coordinates.
function glazing(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.098,
    metalness:.237,transparent:true,depthWrite:false,side:T.DoubleSide,envMapIntensity:.59})
  m.forceSinglePass=true
  m.customProgramCacheKey=()=> 'Auckland Airport curtain wall'
  m.onBeforeCompile=s=>{
    project(s)
    Object.assign(s.uniforms,mat.weather,{reflectedStreet,probeOrigin})
    s.fragmentShader=lampExposure+skyLobe+'uniform samplerCube reflectedStreet;\n'+localReflection+s.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec3 outward=normalize(transpose(mat3(viewMatrix))*normal);
      vec3 sight=normalize(transpose(mat3(viewMatrix))*vViewPosition);
      float fall=pow(1.-abs(dot(outward,sight)),4.);
      vec3 ray=reflect(-sight,outward);
      float scroll=sin(terminalUV.x*3.621)*.0019+cos(terminalUV.y*2.127)*.0013;
      ray=normalize(ray+scroll*vec3(-ray.z,.172,ray.x));
      vec3 reflected=min(vec3(2.2),textureLod(reflectedStreet,streetRay(ray,vViewPosition,.86),.86).rgb);
      if(weatherMode>.5){
        float weight=smoothstep(.076,.243,ray.y);
        reflected=mix(reflected,exteriorSky(ray,.854),.766*weight);
      }
      vec3 tint=vec3(.749,.921,.981);
      vec2 derivative=max(.00022*vec2(1.),fwidth(terminalUV));
      float frit=1.-smoothstep(.029,.035+derivative.y*.714,abs(terminalUV.y-1.071));
      float satin=1.-smoothstep(.018,.024+derivative.y*.714,abs(terminalUV.y-1.137));
      float enamel=min(1.,frit+.564*satin)*min(1.,.061/derivative.y);
      outgoingLight=outgoingLight*.233+reflected*tint*(.566+.252*fall);
      outgoingLight=mix(outgoingLight,vec3(.663,.713,.692),enamel*.667);
      diffuseColor.a=clamp((gl_FrontFacing?.418:.22)+fall*.524+enamel*.339,.184,.941);
      #include <opaque_fragment>
    `)
  }
  rainPanes({weather:mat.weather,screenGlass:m})
  return m
}

// Aluminium rainscreen, routed joints and dirt that gathers at the
// panel corners. Surface coordinates are in metres in the bay frame.
function cladding(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.493,
    metalness:.259,side:T.DoubleSide,envMapIntensity:.706})
  m.customProgramCacheKey=()=> 'Terminal rainscreen'
  m.onBeforeCompile=s=>{
    project(s)
    s.uniforms.claddingGrain={value:mat.fractures}
    s.fragmentShader='uniform sampler2D claddingGrain;\n'+s.fragmentShader.replace(
      '#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=terminalUV/vec2(1.556,.859);
      vec2 gap=abs(fract(q+.5)-.5);
      float delta=max(.00013,.647*max(fwidth(q.x),fwidth(q.y)));
      float seam=(1.-smoothstep(.003,.005+delta,min(gap.x,gap.y)))*min(1.,.009/delta);
      float run=1.-smoothstep(.003,.072+delta,gap.y);
      float dirt=texture2D(claddingGrain,terminalUV*vec2(.426,.081)).r;
      float key=fract(sin(dot(floor(q),vec2(1.724,7.163)))*617.383);
      vec2 stud=abs(gap-vec2(.044,.079));
      float bolt=(1.-smoothstep(.004,.006+delta,length(stud)))*min(1.,.008/delta);
      diffuseColor.rgb*=(.943+.057*key)*(.91+.167*dirt);
      diffuseColor.rgb*=1.-.461*seam-(.097+.149*dirt)*run-.559*bolt;
    `)
  }
  return m
}

// The arrivals hall has a cool blue-grey polished floor. Facade bays
// carry metric coordinates so the joints turn around the terminal arc.
// Illuminate the stone in two layers. Daylight through the windows still
// responds to the sky, the contribution of the recessed fittings does not.
const stone=`
  vec2 tile=terminalUV/.614;
  vec2 gap=abs(fract(tile+.5)-.5)*.614;
  float delta=max(.0001,max(fwidth(terminalUV.x),fwidth(terminalUV.y)));
  float joint=(1.-smoothstep(.0012,.0024+.63*delta,min(gap.x,gap.y)))*min(1.,.0041/delta);
  vec3 fleck=texture2D(chips,terminalUV*1.36).rgb;
  float haze=texture2D(chips,terminalUV*.173).r;
  float key=fract(113.72*sin(dot(floor(tile),vec2(37.41,23.07))));
  float bands=min(abs(terminalUV.y-3.684),abs(terminalUV.y-9.824));
  float inlay=1.-smoothstep(.280,.307+delta,bands);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.197,.226),inlay*.628);
  float arc=terminalUV.y-6.173-.74*sin(terminalUV.x*.178);
  float copper=1.-smoothstep(.842,.853+delta,abs(arc));
  float bronze=1.-smoothstep(.016,.027+delta,abs(abs(arc)-.923));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.517,.259,.153),(.739*copper+.862*bronze));
  diffuseColor.rgb*=(.783+.083*key+.182*haze+.238*fleck)*(1.-.329*joint);
`
function indoor(mat,floor){
  const m=new T.MeshStandardMaterial({
    vertexColors:true,roughness:floor?.298:.724,metalness:.02,envMapIntensity:.142
  })
  m.customProgramCacheKey=()=>floor?'Passenger hall paving':'Interior joinery'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather)
    project(s)
    if(floor){
      s.uniforms.chips={value:mat.aggregate.map}
      s.fragmentShader='uniform sampler2D chips;\n'+s.fragmentShader.replace(
        '#include <color_fragment>','#include <color_fragment>\n'+stone)
    }
    s.fragmentShader=lampExposure+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 upright=transpose(mat3(viewMatrix))*normal;
      vec3 fill=vec3(.323,.312,.291)*(.934+.243*upright.y);
      outgoingLight=outgoingLight*.564+diffuseColor.rgb*fill/max(sceneGrade,vec3(.012));
      ${floor?'':`
      // Acoustic ceiling tiles and the narrow suspended tee grid.
      vec2 panel=terminalUV/.606;
      vec2 gap=abs(fract(panel+.5)-.5);
      float fw=max(.0001,max(fwidth(panel.x),fwidth(panel.y)));
      float seam=(1.-smoothstep(.0022,.0052+.633*fw,min(gap.x,gap.y)))*min(1.,.0078/fw);
      float shade=fract(909.03*sin(dot(floor(panel),vec2(5.23,23.77))));
      float ceiling=step(upright.y,-.993);
      outgoingLight*=1.+ceiling*(.111+shade*.043-.372*seam);
      `}
      #include <opaque_fragment>
      // Keep the polished floor and joinery material families while
      // telling the camera to meter this compensated light after grading.
      gl_FragColor.a=${floor?'.27734375':'.6171875'};
    `)
  }
  return m
}

// Fine aggregate paving cast as long rectangular units. Drain slots
// follow the terminal frontage and cut across the slab grout at the sill.
// The route on a raised covered walk uses the same centreline as the
// pavement mask beyond the building. Keep the stripe continuous at the
// transition to the outdoor footpath.
const coveredPath=greenPath.slice(1,4).map(([u,v],i)=>`
  route=min(route,segmentDistance(terminalUV,vec2(${greenPath[i].join(',')}),vec2(${u},${v})));`).join('')
const canopy=`
  float route=1000.;
  ${coveredPath}
  float stripe=1.-smoothstep(.102,.122+aa,route);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.318,.153)*(.832+.212*wear),stripe);
`
function paving(mat,covered=false){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.752,
    normalMap:mat.path.normalMap,normalScale:new T.Vector2(.197,.197)})
  m.customProgramCacheKey=()=>covered?'Covered walks':'Terminal approach slabs'
  m.onBeforeCompile=s=>{
    project(s)
    s.uniforms.pathAggregate={value:mat.path.map}
    if(covered)s.uniforms.nightLevel=mat.weather.nightLevel
    const route=covered?`
      uniform float nightLevel;
      float segmentDistance(vec2 p,vec2 a,vec2 b){
        vec2 t=b-a;
        return length(p-a-t*clamp(dot(p-a,t)/dot(t,t),0.,1.));
      }
    `:''
    s.fragmentShader=route+'uniform sampler2D pathAggregate;\n'+s.fragmentShader.replace(
      '#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=terminalUV;
      vec2 grid=p/vec2(1.382,.746);
      vec2 seam=abs(fract(grid+.5)-.5)*vec2(1.382,.746);
      float aa=max(.0001,.58*max(fwidth(p.x),fwidth(p.y)));
      float joint=(1.-smoothstep(.0028,.0051+aa,min(seam.x,seam.y)))*min(1.,.0073/aa);
      float chip=texture2D(pathAggregate,p*.41).g;
      float stain=texture2D(pathAggregate,p*.148).r;
      float base=fract(887.43*sin(dot(floor(grid),vec2(23.47,13.85))));
      float run=1.-smoothstep(.036,.041+aa,abs(p.y+.457));
      float slot=1.-smoothstep(.153,.219+aa*22.,abs(fract(p.x*26.38)-.5));
      float wear=smoothstep(.273,.713,chip+.214*stain);
      diffuseColor.rgb*=.65+.116*base+.676*chip+.119*stain;
      diffuseColor.rgb*=1.-joint*(.634-.307*wear);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.114,.127,.136)*(1.-.81*slot),run);
      ${covered?canopy:''}
      `).replace('#include <opaque_fragment>',`
      ${covered?`
      // Hand the true aggregate and stripe colour to the enclosed
      // strip lights as they take over from daylight in the grid.
      outgoingLight=mix(outgoingLight,diffuseColor.rgb*.719,smoothstep(.264,.851,nightLevel));`:''}
      #include <opaque_fragment>
      gl_FragColor.a=.375;
    `)
  }
  return m
}

// An anodised screen over the occupied parking decks. A continuous
// perforation coverage replaces individual holes below pixel scale.
export function airportMaterials(mat){
  mat.airportAlloy=new T.MeshStandardMaterial({
    vertexColors:true,roughness:.392,metalness:.226,envMapIntensity:.782
  })
  mat.airportPane=glazing(mat)
  mat.airportClad=cladding(mat)
  mat.airportFloor=indoor(mat,true)
  mat.airportInside=indoor(mat,false)
  mat.airportPavers=paving(mat)
  mat.airportWalk=paving(mat,true)
  const skin=mat.airportScreen=new T.MeshStandardMaterial({
    vertexColors:true,roughness:.437,metalness:.397,side:T.DoubleSide,envMapIntensity:.65
  })
  skin.customProgramCacheKey=()=>'Auckland Transport Hub'
  skin.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 screenMetres;\n'+s.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nscreenMetres=uv/.585;')
    s.fragmentShader='varying vec2 screenMetres;\n'+s.fragmentShader.replace(
      '#include <color_fragment>',`
      #include <color_fragment>
      vec2 windowScreen=screenMetres;
      vec2 aperture=windowScreen*13.43;
      aperture.x+=.5*mod(floor(aperture.y),2.);
      vec2 span=max(vec2(.0001),fwidth(windowScreen));
      float width=max(span.x,span.y);
      float hole=length(fract(aperture)-.5);
      float cut=1.-smoothstep(.261-.2*width,.314+.2*width,hole);
      float coverage=mix(cut,.268,smoothstep(.014,.048,width));
      vec2 edge=abs(fract(windowScreen/vec2(1.171,1.878)+.5)-.5);
      float joint=1.-smoothstep(.002,.008+min(.042,width*.24),min(edge.x,edge.y));
      diffuseColor.rgb*=1.-.71*coverage-.163*joint;
      `)
  }
}
