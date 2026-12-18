import * as T from '../../vendor/three/three.module.js'

// The worker sends the same four-sided cable to the eye and shadow passes.
// For the eye, lay its two visible edges across the view ray and
// integrate the circular silhouette over the screen pixel. Distant
// conductors remain thin in the gaps between closer insulators.
export function conductorMaterial(){
  const material=new T.MeshLambertMaterial({transparent:true,vertexColors:true})
  const viewport=new T.Vector4(),pixel={value:1/512}
  material.onBeforeRender=renderer=>{
    pixel.value=2/Math.max(1,renderer.getCurrentViewport(viewport).w)
  }
  material.customProgramCacheKey=()=> 'Auckland overhead conductors'
  material.onBeforeCompile=s=>{
    s.uniforms.wirePixel=pixel
    s.vertexShader='varying vec2 wire;\nuniform float wirePixel;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        // The colour channel of this batch carries a radius-length
        // vector along the span. UV.x is arc length around each ring.
        float radius=length(color);
        vec3 axis=normalMatrix*(color/radius);
        vec3 centre=(modelViewMatrix*vec4(position-radius*normalize(normal),1.)).xyz;
        vec3 facing=normalize(-centre);
        vec3 crossAxis=cross(facing,axis);
        vec3 side=crossAxis/max(length(crossAxis),.00001);
        float sideSign=abs(uv.x-3.14159*radius)<1.7*radius?1.:-1.;
        float pad=wirePixel*max(0.,-centre.z)/projectionMatrix[1][1];
        wire=vec2(sideSign*(radius+1.27*pad),radius);
        vNormal=normalize(cross(axis,side));
        vColor.rgb=vec3(.021,.022,.019)+vec3(.048,.048,.045)*(1.-smoothstep(.0082,.0119,radius));
      `)
      .replace('#include <project_vertex>',`
        vec4 mvPosition=vec4(centre+wire.x*side,1.);
        gl_Position=projectionMatrix*mvPosition;
      `)
    s.fragmentShader='varying vec2 wire;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float pitch=max(.000001,length(vec2(dFdx(wire.x),dFdy(wire.x))));
      float area=clamp(.5+(wire.y-abs(wire.x))/pitch,0.,min(1.,2.*wire.y/pitch));
      if(area<.01)discard;
      diffuseColor.a=1.-pow(1.-area,1.65);
    `)
  }
  return material
}
