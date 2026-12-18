// Project the reflected eye through a plane parallel to the glazing.
// A coarse cone about the façade normal provides a shared wall distance,
// stable across jambs, neighbouring windows and the edges of near trees.
// This keeps straight poles straight where the cubemap depth has a jump.
// Probe alpha stores 12/(12 + metres). No additional textures are needed.
export const domesticReflection=`
  vec3 windowView(vec3 ray,vec3 outward,vec3 toEye,float gloss){
    float side=float(textureSize(reflectedStreet,0).x);
    vec3 delta=(cameraPosition-probeOrigin)-transpose(mat3(viewMatrix))*toEye;
    float distance2=dot(delta,delta);
    vec3 r=normalize(ray),q=r;
    if(distance2<1521.){
      vec3 axis=normalize(vec3(outward.x,.0001,outward.z));
      float horizon=max(1.,log2(max(side,2.))-3.36);
      float invD=textureLod(reflectedStreet,axis+vec3(0.,.028,0.),horizon).a;
      float d=12./max(invD,.027)-12.;
      float range=mix(18.75,clamp(d,7.54,42.),.657*smoothstep(0.,.058,invD));
      float behind=max(3.,range-dot(delta,axis));
      float valid=1.-smoothstep(16.,39.,sqrt(distance2));
      float gain=max(0.,dot(r,axis))*valid/behind;
      q=normalize(r+gain*delta);
    }
    vec3 dx=dFdx(q),dy=dFdy(q);
    float spread=sqrt(max(dot(dx,dx),dot(dy,dy)));
    // A sub-texel roughness floor keeps the silhouette of a nearby van
    // or tree from breaking into steps in a 256-pixel street probe.
    float mip=clamp(log2(max(1.,side*max(.57*spread,gloss))),.487,4.16);
    vec4 capture=textureLod(reflectedStreet,q,mip);
    vec3 environment=capture.rgb;
    if(weatherMode>.5&&r.y>-.082){
      // At roof edges the probe contains both reflected sky and brick.
      // Use depth to spare pale walls and sunlit hedges the blue sky tint.
      float openSky=1.-smoothstep(.028,.094,capture.a);
      float fade=smoothstep(-.082,.057,r.y);
      vec3 sky=min(exteriorSky(r,mip+.767),vec3(5.11));
      environment=mix(environment,sky,openSky*fade*.895);
    }
    return environment;
  }

  // Unpolarised Fresnel reflectance of float glass, including successive
  // air/glass interfaces in an older single light or a sealed double unit.
  float paneReflectance(float incident,float layers){
    float k=sqrt(1.31+incident*incident);
    vec2 c=incident*vec2(1.,2.31);
    vec2 ratio=(c-k)/(c+k);
    float f=dot(ratio,ratio)*.5;
    return (layers*f)/(1.+(layers-1.)*f);
  }
`
