// Optical finish for a two-sided hanging street mirror. The worker stores
// each vertex's horizontal offset from the suspension axis in map metres.
// Pivot about that axis, transforming the optical normal with the metal.
// The street probe is the one already used by every other reflective pane.
import {mirrorMaterial} from '../mirrors.js'
import {discCentre} from './architecture-public-oconnell-plan.js'

export function hangingMirror(weather){
  const m=mirrorMaterial()
  const compile=m.onBeforeCompile
  // During the probe pass the shared cubemap points at its empty
  // fallback. Suppress this one disc there, avoiding a black self-image
  // without another cubemap or a second street traversal.
  const capturing={value:false}
  m.onBeforeRender=renderer=>{
    capturing.value=renderer.getRenderTarget()?.isWebGLCubeRenderTarget===true
  }
  m.customProgramCacheKey=()=> 'Pivoted street mirror'
  m.onBeforeCompile=s=>{
    compile(s)
    Object.assign(s.uniforms,{windVector:weather.windVector,weatherTime:weather.weatherTime,capturing})
    s.vertexShader=`
      uniform vec2 windVector;
      uniform float weatherTime;
      uniform bool capturing;
      varying vec2 vDisc;
    `+s.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      vec2 axis=objectNormal.zx*vec2(1.,-1.);
      vDisc=vec2(dot(uv,axis),position.y-${discCentre[1]});
      float breeze=clamp(length(windVector)*.112,0.,1.);
      float swing=breeze*(.023*sin(.732*weatherTime)+.012*sin(1.131*weatherTime+.93));
      mat2 pivot=mat2(cos(swing),-sin(swing),sin(swing),cos(swing));
      objectNormal.xz=pivot*objectNormal.xz;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.xz+=pivot*uv-uv;
    `).replace('#include <project_vertex>',`
      #include <project_vertex>
      if(capturing)gl_Position=vec4(0.,0.,-2.,1.);
    `)
    s.fragmentShader='varying vec2 vDisc;\n'+s.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // Slightly dished burnished brass on the reverse. The silver
        // face is completely flat apart from the narrow perimeter lip.
        float patina=1.-step(.31,vColor.b);
        float brass=max(patina,smoothstep(1.168,1.181,length(vDisc)));
        vec2 ripple=sin(vDisc*vec2(7.91,9.48)+vDisc.yx*5.37);
        vec2 relief=vDisc*.086+ripple*.016;
        vec3 across=cross(viewMatrix[1].xyz,normal);
        normal=normalize(normal+patina*(across*relief.x+cross(normal,across)*relief.y));
      `)
      .replace('#include <opaque_fragment>',`
        float joint=abs(abs(vDisc.x)-abs(vDisc.y));
        float feather=max(.001,fwidth(joint)*.76);
        float seam=1.-smoothstep(.003,.004+feather,joint);
        vec3 bronze=vec3(.992,.719,.343)*(1.-.167*seam);
        outgoingLight*=mix(vec3(1.),bronze,brass);
        #include <opaque_fragment>
      `)
  }
  return m
}
