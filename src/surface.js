// Bounded traversal through a measured height map. Gradients come from
// the undisplaced surface, so a crack cannot select a much blurrier mip
// level just because the viewing ray crossed its rim.
export const reliefGLSL=`
  uniform sampler2D reliefMap;
  vec2 surfaceUV(vec2 uv,vec2 ray,vec2 gx,vec2 gy){
    if(dot(ray,ray)<1.e-9)return uv;
    float depth=.5;
    float level=1.;
    float stepHeight=1./float(RELIEF_STEPS);
    for(int i=0;i<RELIEF_STEPS;i++){
      depth-=stepHeight;
      float altitude=textureGrad(reliefMap,uv+ray*depth,gx,gy).g;
      float d=depth+.5-altitude;
      if(d<=0.){
        depth+=stepHeight*clamp(-d/max(.0001,level-d),0.,1.);
        break;
      }
      level=d;
    }
    return uv+ray*depth;
  }
`
export function measuredSurface(shader,map){
  // Three shares the material's defines with this callback. Modifying
  // that object here would change the cache key on the next draw.
  shader.defines={...shader.defines,RELIEF_STEPS:map.userData.steps}
  shader.uniforms.reliefMap={value:map}
  shader.fragmentShader=reliefGLSL+shader.fragmentShader
}

// Project the observer onto the actual UV axes of each sloping street.
export function roadSurface(shader,map){
  measuredSurface(shader,map)
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <map_fragment>',`
      vec2 dx=dFdx(vMapUv),dy=dFdy(vMapUv);
      mat2 groundBasis=mat2(dFdx(site.xz),dFdy(site.xz));
      vec3 eyeToRoad=site-cameraPosition;
      float scale=1.-smoothstep(4.61,10.23,length(eyeToRoad));
      vec2 ray=vec2(0.);
      if(scale>0.&&abs(determinant(groundBasis))>1.e-12){
        vec2 across=-eyeToRoad.xz*.0138*scale/max(.89,-eyeToRoad.y);
        ray=mat2(dx,dy)*(inverse(groundBasis)*across);
      }
      vec2 aggregateUV=surfaceUV(vMapUv,ray,dx,dy);
      vec3 properties=textureGrad(reliefMap,aggregateUV,dx,dy).rgb;
      diffuseColor*=textureGrad(map,aggregateUV,dx,dy);
    `)
    .replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=clamp(roughness+2.41*(properties.b-.931),.648,.978);
      diffuseColor.rgb*=clamp(1.+1.16*(properties.r-.966),.73,1.042);
    `)
    .replace('#include <normal_fragment_maps>',`
      vec3 mapN=textureGrad(normalMap,aggregateUV,dx,dy).xyz*2.-1.;
      mapN.xy*=normalScale;
      normal=normalize(tbn*mapN);
    `)
}
