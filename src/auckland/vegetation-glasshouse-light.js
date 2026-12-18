// A lightly tinted, hand-set pane. Panel coordinates are continuous across
// the barrel roof. The rolled glass bends the reflected sky independently
// of the much larger curvature of the roof.
import * as T from 'three'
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
      vec2 edge=(1.-smoothstep(vec2(.006),.017+fw*.796,min(uv,1.-uv)))*min(1.,.035/fw);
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
      float glass=.206+.157*roof;
      diffuseColor.a=min(.944,(gl_FrontFacing?glass:.173)+.481*fresnel+bloom*.651);
      #include <opaque_fragment>
    `)
  }
  rainPanes({screenGlass:m,weather:mat.weather})
}

