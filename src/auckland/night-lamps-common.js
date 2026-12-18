// The sea and inland ponds share one oblique camera. Only its layer sees
// LED apertures during the geometry pass. The main eye uses HDR post.
export const reflectedLamps=26

// Shared view reconstruction for the finite street and architectural
// projectors. Reads the camera depth before grading and temporal resolve.
export const optics=`
uniform sampler2D lampDepth;
uniform vec2 lampClip;
uniform vec4 lampLens;
uniform vec2 lampSize;
uniform float rainLevel;
uniform float mistDensity;
float lampZ(vec2 uv){
  float d=textureLod(lampDepth,clamp(uv,vec2(0.),vec2(1.)),0.).r;
  return lampClip.x*lampClip.y/(lampClip.y*(1.-d)+lampClip.x*d);
}
vec3 lampRay(vec2 p){
  return vec3((p*2.-1.+lampLens.zw)*lampLens.xy,-1.);
}
`
export const surfaceNormal=`
vec3 lampHalfVector(vec3 l,vec3 v){
  // A leaf seen directly in front of an emitter can make l and v
  // exactly opposite. The specular contribution then vanishes.
  vec3 h=l+v;
  return h*inversesqrt(max(1e-10,dot(h,h)));
}
vec3 litNormal(vec2 uv,vec3 ray,float z){
  vec2 du=vec2(1./lampSize.x,0.),dv=vec2(0.,1./lampSize.y);
  float l=lampZ(uv-du)-z,r=lampZ(uv+du)-z;
  float b=lampZ(uv-dv)-z,t=lampZ(uv+dv)-z;
  // Use the nearer depth derivative at silhouettes. Factor out the
  // distance before differencing to preserve minute kerb gradients.
  vec3 a=vec3(2.*lampLens.x/lampSize.x*z,0.,0.)+ray*(abs(l)<abs(r)?-l:r);
  vec3 c=vec3(0.,2.*lampLens.y/lampSize.y*z,0.)+ray*(abs(b)<abs(t)?-b:t);
  vec3 n=transpose(mat3(viewMatrix))*cross(a,c);
  return n*inversesqrt(max(1e-14,dot(n,n)));
}
`
