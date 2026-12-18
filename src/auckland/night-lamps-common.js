// The sea and inland ponds share one oblique camera. Only its layer sees
// LED apertures during the geometry pass. The main eye uses HDR post.
export const reflectedLamps=26

// Keep the illumination on the road and its filtered image at the
// horizon on the same dimming schedule and colour per measured lamp.
export const streetSpectrum=`
uniform vec2 streetDusk;
vec3 roadColour(float kind,float salt){
  vec3 white=mix(vec3(1.,.733,.492),vec3(.947,.927,.867),salt);
  if(kind==0.)white=mix(vec3(1.,.659,.368),vec3(1.,.869,.676),smoothstep(.16,.95,salt));
  if(kind==3.||kind==5.)white=vec3(.992,.943,.857);
  if(kind==1.)white=mix(white,vec3(1.,.814,.602),.32);
  if(kind==2.||kind==7.)white=mix(vec3(1.,.481,.204),vec3(1.,.73,.452),salt);
  return white;
}
float nightDimmer(float kind,float salt,vec2 site){
  // The Auckland Transport LED programme dims quiet roads overnight.
  // Simulate a gradual transition with less dimming on arterial routes.
  float quiet=(1.-smoothstep(4.11,5.59,localHours))*smoothstep(.03,.663,localHours);
  float dim=kind==0.?.316:kind==1.?.164:kind==2.?.216:0.;
  float strength=(.867+.221*salt)*(1.-dim*quiet);
  // Offset neighbouring streets in time. The grid is stationary
  // in survey space. The six-bit variation matches the horizon map.
  if(streetDusk.y>0.&&(kind<=3.||kind==5.)){
    vec2 block=floor(site*vec2(.0061,.0057));
    float offset=fract(dot(block,vec2(.618034,.317838))+.293);
    float sensor=.838*offset+.162*floor(63.*salt+.5)/63.;
    float delay=kind==0.?.198*sensor:kind==1.?.087*sensor:kind==2.?.128*sensor:.012;
    float phase=smoothstep(.296+delay,.608+delay,streetDusk.x);
    strength*=phase*streetDusk.y;
  }
  return strength;
}
`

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
