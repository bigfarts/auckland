import * as T from '../../vendor/three/three.module.js'
import {home} from './archive.js'
import {sunDir} from '../materials.js'

export const trafficShadow=`
uniform bool onRoad;
uniform highp sampler2DShadow carSun;
uniform mat4 carClip;
float vehicleShadow(float beam,vec3 pos,vec3 N){
  if(!onRoad||beam<.004||dot(vViewPosition,vViewPosition)>15500.)return beam;
  vec3 n=transpose(mat3(viewMatrix))*N;
  vec3 p=(carClip*vec4(pos+n*.042,1.)).xyz;
  float edge=max(max(abs(p.x-.5),abs(p.y-.5)),abs(p.z-.5));
  if(edge>=.5)return beam;
  p.z-=.000163;
  vec2 dx=vec2(.41,.163)/vec2(textureSize(carSun,0));
  float visible=.5*(texture(carSun,p+vec3(dx,0.))+texture(carSun,p-vec3(dx,0.)));
  return min(beam,mix(visible,1.,smoothstep(.432,.496,edge)));
}
`
const light=trafficShadow+`
uniform highp sampler2DShadow worldSun;
uniform mat4 sunClip;
uniform vec3 solarAxis;
#if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF) && NUM_DIR_LIGHT_SHADOWS > 0
uniform vec3 solarDisc;
// The two pairs of weights on each axis become a single bilinear
// comparison per quadrant. The weights and their slopes meet at cell edges.
float contactSun(highp sampler2DShadow map,vec2 lo,vec2 hi,vec2 w,float z){
  float a=mix(texture(map,vec3(lo,z)),texture(map,vec3(hi.x,lo.y,z)),w.x);
  float b=mix(texture(map,vec3(lo.x,hi.y,z)),texture(map,vec3(hi,z)),w.x);
  return mix(a,b,w.y);
}
// Compare the same depth map at the receiver and 4.1 m towards the sun.
// Their difference is the coverage of nearby objects. Only distant
// blockers like an overhanging canopy get the wider penumbra.
float filteredSun(highp sampler2DShadow map,vec2 size,float strength,float bias,float radius,vec4 proj){
  if(dot(vViewPosition,vViewPosition)>576.)return 1.;
  vec3 q=proj.xyz/proj.w;
  if(max(abs(q.x-.5),abs(q.y-.5))>.5||q.z>1.)return 1.;
  q.z+=bias;
  // The fast 1.36-texel aperture cancels alternating subpixel
  // blockers at every phase. A narrower kernel matches the original
  // 1.08-texel contact aperture for the split-depth path.
  #ifdef CROWN_SCATTER
    const bool fast=true;
  #else
    bool fast=solarDisc.x==0.;
  #endif
  vec2 cell=q.xy*size-.5;
  vec2 f=fract(cell),g=1.-f;
  vec2 left,right,w;
  if(fast){
    vec2 shoulder=.8*(f*g)*(f*g);
    left=.25*g*g+shoulder;
    right=.25*f*f+shoulder;
    w=.25+.5*f;
  }else{
    // Variance per axis of a uniform disc plus bilinear reconstruction:
    // R²/4 + 1/6. These cubic weights reproduce it at all translations.
    const float a=1.08*1.08/8.+1./12.;
    const float b=2.*a-.5;
    left=g*g*(a+b*f);
    right=f*f*(a+b*g);
    w=f+left-right;
  }
  vec2 centre=floor(cell)+.5;
  vec2 lo=(centre-left/(1.-w))/size;
  vec2 hi=(centre+1.+right/w)/size;
  float visible=contactSun(map,lo,hi,w,q.z);
  if(fast){
    return mix(1.,visible,strength);
  }else{
    // Count the same contact samples at both depths. Keep one unit
    // of total weight when combining with the six outer solar samples.
    float distant=q.z-solarDisc.y;
    float open=1.-(contactSun(map,lo,hi,w,distant)-visible);
    float phi=solarDisc.z+(interleavedGradientNoise(gl_FragCoord.xy)-.5)*.13;
    if(open>.004){
      // Count distant sky conditional on a clear near path. Counting
      // nearby blockers as sky leaks sun through a continuous surface
      // wherever its sloping shadow crosses the 4.1 m depth split.
      float sky=visible;
      float samples=open;
      for(int i=0;i<6;i++){
        vec2 uv=q.xy+vogelDiskSample(i,6,phi)*(solarDisc.x*12.5);
        float ray=texture(map,vec3(uv,q.z));
        sky+=ray;
        samples+=1.-(texture(map,vec3(uv,distant))-ray);
      }
      open*=sky/samples;
    }
    return mix(1.,open,strength);
  }
}
#else
#define filteredSun getShadow
#endif
vec3 districtPosition(){
  return cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
}
float staticBeam(float nearShadow,vec3 N){
  float distanceM=length(vViewPosition);
  if(distanceM<17.)return nearShadow;
  vec3 n=transpose(mat3(viewMatrix))*N;
  float ns=dot(n,solarAxis);
  #ifdef CROWN_SCATTER
    vec3 pos=districtPosition()+n*(.148-.061*abs(ns))*sign(ns);
  #else
    vec3 pos=districtPosition()+n*.023*sign(ns);
  #endif
  vec3 p=(sunClip*vec4(pos,1.)).xyz;
  float bound=max(max(abs(p.x-.5),abs(p.y-.5)),abs(p.z-.5));
  if(bound>=.5)return 1.;
  vec2 size=vec2(textureSize(worldSun,0));
  #ifdef CROWN_SCATTER
    p.z-=.000131;
    vec2 r=vec2(.542,.198)/size;
    vec2 q=vec2(-r.y,r.x);
    float shaded=.25*(texture(worldSun,p+vec3(r,0.))+
                       texture(worldSun,p-vec3(r,0.))+
                       texture(worldSun,p+vec3(q,0.))+
                       texture(worldSun,p-vec3(q,0.)));
  #else
    // Transform the geometric receiver plane into the directional
    // light's orthographic coordinates. Its rows already include the UV
    // transform and the actual depth range. No screen derivatives cross
    // a different surface at an eave or the end of a retaining wall.
    mat3 axes=transpose(mat3(sunClip));
    vec3 scale2=vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
    vec3 inverse2=1./max(vec3(1.e-15),scale2);
    vec3 plane=(mat3(sunClip)*n)*inverse2;
    float rangeM=sqrt(inverse2.z);
    vec2 rise=-sign(plane.z)*plane.xy/size;
    // Bilinear hardware compares all four neighbours at ONE depth.
    // Keep the wider kernel along the receiver. Where a single texel
    // rises over 43 mm, compare its centre at the actual plane depth
    // and reconstruct linearly. Do not lift the whole wall by a texel.
    vec2 h=abs(rise);
    vec2 aperture=vec2(.147,.114)*(1.-smoothstep(vec2(.022),vec2(.043),h));
    vec2 margin=max(vec2(0.),min(h,.086-h));
    vec2 cell=p.xy*size-.5;
    vec2 base=floor(cell)+.5,f=fract(cell),g=1.-f;
    vec2 w=f+aperture*(1.-2.*f);
    vec2 lo=(base-aperture*g*g/max(1.-w,vec2(.00001)))/size;
    vec2 hi=(base+1.+aperture*f*f/max(w,vec2(.00001)))/size;
    // Grazing receivers span more depth per texel. Allow the
    // coarser map to reach towards the sun, while limiting how
    // far a neighbour can reach behind the receiver at a silhouette.
    float ray=max(abs(plane.z),rangeM*.16);
    float start=-dot(rise,f)-margin.x-margin.y;
    vec4 dz=(start+vec4(0.,rise,rise.x+rise.y))/ray;
    vec4 z=p.z-.000024+clamp(dz,vec4(-1.8/rangeM),vec4(.58/rangeM));
    float lower=mix(texture(worldSun,vec3(lo,z.x)),texture(worldSun,vec3(hi.x,lo.y,z.y)),w.x);
    float upper=mix(texture(worldSun,vec3(lo.x,hi.y,z.z)),texture(worldSun,vec3(hi,z.w)),w.x);
    float shaded=mix(lower,upper,w.y);
  #endif
  shaded=mix(shaded,1.,smoothstep(.467,.498,bound));
  return mix(nearShadow,shaded,smoothstep(17.,23.87,distanceM));
}
float districtBeam(float nearShadow,vec3 N,vec3 geometric){
  #ifdef CROWN_SCATTER
    vec3 receiver=N;
  #else
    vec3 receiver=dot(geometric,geometric)>.01?geometric:N;
  #endif
  return vehicleShadow(staticBeam(nearShadow,receiver),districtPosition(),N);
}
`
const c=home.cos,r=home.sin
const grids=`
uniform highp sampler3D cityLight;
uniform vec4 fineGrid;
uniform vec4 wideGrid;
vec3 surveyAxis(vec3 v){
  return vec3(v.x*${c}+v.z*${r},v.z*${c}-v.x*${r},v.y);
}
vec4 gatherBox(vec4 grid,vec3 p,vec3 normal,vec3 cells,float base,out float amount){
  vec3 u=(p-grid.xyz)*grid.w;
  vec3 edge=min(u,cells-u);
  amount=smoothstep(1.,8.5,min(edge.z,min(edge.x,edge.y)));
  if(amount<.0001)return vec4(0.);
  #ifdef CROWN_SCATTER
    vec3 offset=normal*.37;
  #else
    vec3 offset=normal*.836;
  #endif
  vec3 uv=clamp(u+offset,vec3(.5),cells-.5)/cells;
  uv.z=base+uv.z*.25;
  vec4 incoming=texture(cityLight,uv);
  vec4 harmonic=texture(cityLight,uv+vec3(0.,0.,.25));
  vec3 lobe=harmonic.rgb*(255./127.)-1.;
  float cosine=dot(lobe,normal);
  #ifdef CROWN_SCATTER
    cosine=cosine*.68+.051;
  #endif
  vec3 rgb=incoming.rgb*incoming.rgb*(1.69*max(.154,1.+2.*cosine));
  float strength=dot(rgb,vec3(.24,.66,.1));
  // Match the gain and black level of the street-centre light field.
  vec3 bounced=mix(vec3(strength),rgb,.789)*1.21+vec3(.014,.013,.012);
  return vec4(bounced,harmonic.a);
}
vec4 localIrradiance(vec3 normal,out float coverage){
  vec3 pos=surveyAxis(districtPosition())+vec3(${home.x},${home.z},${home.alt});
  vec3 n=surveyAxis(transpose(mat3(viewMatrix))*normal);
  vec3 cells=vec3(textureSize(cityLight,0))*vec3(1.,1.,.25);
  float nearAmount,farAmount;
  vec4 value=gatherBox(fineGrid,pos,n,cells,0.,nearAmount);
  coverage=nearAmount;
  if(nearAmount<.999){
    vec4 surrounding=gatherBox(wideGrid,pos,n,cells,.5,farAmount);
    float k=(1.-nearAmount)*farAmount;
    coverage+=k;
    value=mix(value,surrounding,k/max(.0001,coverage));
  }
  return value;
}
`
const applyBounce=`
  #include <lights_fragment_end>
  if(fineGrid.w>0.){
    float gridWeight;
    vec4 beam=localIrradiance(normal,gridWeight);
    #ifdef STANDARD
      vec3 baseLayer=material.diffuseContribution;
    #else
      vec3 baseLayer=material.diffuseColor;
    #endif
    reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,baseLayer*beam.rgb,gridWeight);
    float gloss=clamp(.28+beam.a*1.04+.41*dot(beam.rgb,vec3(.24,.66,.1)),.22,1.08);
    reflectedLight.indirectSpecular*=mix(1.,gloss,gridWeight);
  }
  #ifndef CROWN_SCATTER
    float viewSpan=length(vViewPosition);
    float aboveGround=(transpose(mat3(viewMatrix))*vViewPosition).y;
    float highAngle=smoothstep(11.,86.,aboveGround);
    float scaleRange=smoothstep(66.-47.*highAngle,299.-146.*highAngle,viewSpan);
    float zenith=max(.0,(transpose(mat3(viewMatrix))*normal).y);
    // Bring the street's physically lit surfaces towards the same
    // radiometric response as the surveyed buildings at their join.
    reflectedLight.directDiffuse*=1.-(.215+.232*zenith)*scaleRange;
    reflectedLight.indirectDiffuse*=1.-.273*scaleRange;
    reflectedLight.indirectSpecular*=1.-.42*scaleRange; 
  #endif
`
// Clipping a quad exactly onto a contour can leave a vanishing normal.
// Fall back to the unperturbed surface, or finally the geographic up axis,
// before a reflected ray queries the sky or the irradiance cache.
const irradiance=`
  if(!(dot(normal,normal)>.01)){
    normal=dot(nonPerturbedNormal,nonPerturbedNormal)>.01?
      nonPerturbedNormal:mat3(viewMatrix)[1];
  }
`+T.ShaderChunk.lights_fragment_begin
  .replace(/getShadow\( directionalShadowMap[^;]+? \)/,s=>'districtBeam('+s.replace('getShadow','filteredSun')+',geometryNormal,nonPerturbedNormal)')
  .replace('getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )',
   'getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )*vec3(.911,.962,1.043)')

// All transient surfaces, including instanced crowns, share a rolling
// cascade. Keep the baked surfaces on their own calibrated light field.
export function regionalSun(m,overview){
  if(!overview||!m?.isMaterial||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial)||m.userData.regionalSun)return m
  const hook=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.userData.regionalSun=true
  // The opaque pass stores the material at the resolved depth in alpha.
  // Blend the colour of transparent panels over it, keeping that tag.
  // Otherwise railings over leaves can spuriously mark a prelit tunnel.
  if(m.transparent&&!m.depthWrite&&m.blending===T.NormalBlending){
    m.blending=T.CustomBlending
    m.blendSrc=m.premultipliedAlpha?T.OneFactor:T.SrcAlphaFactor
    m.blendDst=T.OneMinusSrcAlphaFactor
    m.blendSrcAlpha=T.ZeroFactor
    m.blendDstAlpha=T.OneFactor
  }
  m.customProgramCacheKey=()=> 'Auckland daylight '+key
  m.onBeforeCompile=(s,r)=>{
    hook.call(m,s,r)
    Object.assign(s.uniforms,overview)
    if(m.userData.vegetation&&!m.userData.trunk)s.defines={...s.defines,CROWN_SCATTER:1}
    s.uniforms.solarAxis={value:sunDir}
    s.fragmentShader=s.fragmentShader
      .replace('#include <lights_fragment_begin>',irradiance)
      .replace('#include <lights_fragment_end>',applyBounce)
      .replace('void main() {',light+grids+'\nvoid main() {')
  }
  return m
}
export function daylight(mat,overview){
  mat.overview=overview
  for(const item of Object.values(mat))regionalSun(item,overview)
}
