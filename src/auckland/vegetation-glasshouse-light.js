// A lightly tinted, hand-set pane. Panel coordinates are continuous across
// the barrel roof. The rolled glass bends the reflected sky independently
// of the much larger curvature of the roof.
import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'
import {localReflection,probeOrigin} from '../reflections.js'
import {lampExposure,skyLobe} from './architecture-light.js'
import {rainPanes} from './rain-glass.js'

export function winterGlass(mat){
  const m=mat.winterGlass=new T.MeshPhongMaterial({
    vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,
    specular:0x657276,shininess:64
  })
  m.forceSinglePass=true
  m.customProgramCacheKey=()=> 'Auckland Wintergardens rolled glass'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather,{reflectedStreet,probeOrigin})
    const transfer='varying vec2 winterUV;\n'
    s.vertexShader=transfer+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwinterUV=uv;')
    s.fragmentShader=transfer+lampExposure+skyLobe+
      'uniform samplerCube reflectedStreet;\n'+localReflection+
      s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 cell=floor(winterUV),uv=fract(winterUV);
      float pour=fract(sin(dot(cell,vec2(12.283,71.914)))*8987.271);
      vec2 fw=max(fwidth(winterUV),vec2(.00024));
      vec2 edge=(1.-smoothstep(vec2(.006),.017+fw*.796,min(uv,1.-uv)))*min(vec2(1.),.035/fw);
      float grime=1.-smoothstep(.018,.413,min(uv.y,1.-uv.y));
      vec3 outward=normalize(transpose(mat3(viewMatrix))*normal);
      vec3 viewRay=normalize(transpose(mat3(viewMatrix))*vViewPosition);
      float fresnel=pow(1.-abs(dot(viewRay,outward)),4.);
      vec3 ray=reflect(-viewRay,outward);
      float wobble=.0046*sin(12.34*uv.x-2.374*uv.y)*min(1.,.082/fw.x);
      ray=normalize(ray+vec3(ray.z,.26,-ray.x)*((pour-.5)*.026+wobble));
      vec3 reflection=textureLod(reflectedStreet,streetRay(ray,vViewPosition,.79),1.28).rgb;
      if(weatherMode>.5)reflection=mix(reflection,exteriorSky(ray,.87),.89*smoothstep(.031,.251,ray.y));
      vec3 bath=min(vec3(3.),reflection)*vec3(.694,.829,.877);
      float seal=max(edge.x,edge.y*.764);
      float roof=smoothstep(.36,.893,abs(outward.y));
      float bloom=.121*grime+.083*pour+.343*seal;
      outgoingLight=mix(outgoingLight*(.242+bloom),bath,.681+.172*fresnel);
      outgoingLight+=bloom*diffuseColor.rgb*.072;
      float glass=.271+.237*roof;
      diffuseColor.a=min(.944,(gl_FrontFacing?glass:.173)+.481*fresnel+bloom*.651);
      #include <opaque_fragment>
    `)
  }
  rainPanes({screenGlass:m,weather:mat.weather})

  const water=mat.winterWater=new T.MeshPhongMaterial({
    vertexColors:true,specular:0xaac1b3,shininess:76
  })
  water.customProgramCacheKey=()=> 'Tropical House basin'
  water.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather,{reflectedStreet,probeOrigin})
    const transfers='varying vec2 basinUV;\n'
    s.vertexShader=transfers+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbasinUV=uv;')
    s.fragmentShader=transfers+'uniform samplerCube reflectedStreet;\n'+localReflection+
      'uniform float weatherTime;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 ripple=sin(36.1*basinUV+weatherTime*.69)*.004+.007*sin(8.2*basinUV.yx+weatherTime);
      vec3 ray=normalize(transpose(mat3(viewMatrix))*vViewPosition);
      vec3 bounce=reflect(-ray,normalize(vec3(ripple.x,1.,ripple.y)));
      vec3 image=textureLod(reflectedStreet,streetRay(bounce,vViewPosition,.86),1.02).rgb;
      float sheen=.054+.466*pow(1.-abs(ray.y),4.2);
      outgoingLight=mix(outgoingLight,min(image,vec3(1.6)),sheen);
      #include <opaque_fragment>
    `)
  }
  const foliage=mat.winterPetal=new T.MeshLambertMaterial({
    vertexColors:true,side:T.DoubleSide
  })
  foliage.customProgramCacheKey=()=> 'Wintergarden folded blades'
  foliage.onBeforeCompile=s=>{
    const transfers='varying vec2 leafCoord;\n'
    s.uniforms.winterFill=mat.weather?.diffuseFlux||{value:new T.Vector3(1,1,1)}
    s.vertexShader=transfers+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nleafCoord=uv;')
    s.fragmentShader=transfers+'uniform vec3 winterFill;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float radius=abs(leafCoord.x);
      float crossvein=leafCoord.y*57.-radius*2.79;
      float line=1.-smoothstep(.011,.083,radius);
      float glint=(1.-smoothstep(.13,.78,fwidth(crossvein)))*cos(crossvein*6.28318);
      diffuseColor.rgb*=.864+.15*radius+.084*glint+.524*line;
    `).replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(.17,.292,.11)*winterFill;
      #include <opaque_fragment>
    `)
  }
}
