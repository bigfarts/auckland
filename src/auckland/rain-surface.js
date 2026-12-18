import * as T from '../../vendor/three/three.module.js'
import {depthGLSL} from '../resolve.js'
import {FullScreenQuad} from '../../vendor/three/Pass.js'
import {wetGeometry,rainSites} from './rain-common.js'
import {rainCoverGLSL} from './rain-cover.js'
import {nearPolishedStation} from './station-reflect.js'
import {nearAirportFloor} from './airport-reflect.js'
import {nearWharfFloor} from './ferry-volumes.js'
import {nearGlennFloor} from './university-glenn-plan.js'

// Position p has positive view depth. Convert it to world coordinates
// before measuring slopes, water cover or ripple scales.
export const rainGLSL=`
uniform sampler2D rainImage;
uniform vec2 rainExtent;
uniform samplerCube rainProbe;
uniform float rainMip;
uniform bool stationGloss;
${wetGeometry}
${rainSites}
${rainCoverGLSL}

vec3 poolRipple(vec2 p,float time,float pixelM,vec2 toEye){
  vec4 hit=rainImpact(floor(p/impactSpan),time,rainLevel);
  if(hit.w<=.001||hit.z>.396)return vec3(0.);
  vec2 delta=p-hit.xy;
  float radius=length(delta);
  vec2 radial=delta/max(.001,radius);
  float front=radius-(.005+(.174+.083*hit.w)*hit.z);
  float packet=smoothstep(-.046,-.017,front)*(1.-smoothstep(.003,.014,front));
  float fade=hit.w*packet*(1.-smoothstep(.181,.39,hit.z))*(1.-smoothstep(.093,.114,radius));
  float wave=front*(291.+37.*hit.w);
  float tap=fade*sin(wave)*(1.-smoothstep(.003,.018,pixelM));
  // Light catches only parts of the wave train, on opposite sides of
  // successive crests. Avoid drawing a complete white circle on the road.
  float angle=dot(radial,toEye);
  float crest=abs(angle*cos(wave-.48));
  float sparkle=fade*(.071+.716*crest*crest)*(1.-smoothstep(.003,.019,pixelM));
  return vec3(radial*tap,sparkle);
}
vec3 rainNormal(vec3 p){
  vec3 a=positionAt(uv0+vec2(pixel.x,0.))-p,b=p-positionAt(uv0-vec2(pixel.x,0.));
  vec3 c=positionAt(uv0+vec2(0.,pixel.y))-p,d=p-positionAt(uv0-vec2(0.,pixel.y));
  vec3 face=cross(abs(c.z)<abs(d.z)?c:d,abs(a.z)<abs(b.z)?a:b);
  face*=inversesqrt(max(1.e-27,dot(face,face)));
  if(dot(face,p)>0.)face=-face;
  return mat3(eyeToWorld)*vec3(face.xy,-face.z);
}
vec3 wetSurround(vec3 direction,float rough,float close){
  float azimuth=atan(direction.z,direction.x+.0000001)*.15915494+.5;
  float altitude=asin(clamp(direction.y,-1.,1.))*.31830989+.5;
  vec3 sky=textureLod(weatherSky,vec2(azimuth,altitude),clamp(rough*56.,1.,5.8)).rgb;
  vec3 below=vec3(.108,.118,.128)*sceneGrade;
  sky=mix(below,min(sky,vec3(7.)),smoothstep(-.053,.219,direction.y));
  if(close>.001&&rainMip>.5){
    // Recover buildings and canopies outside the current eye frustum
    // from the existing street probe. Strong sky returns in the daytime
    // captures are replaced by the current sky, including at night.
    float width=clamp(.067+rough*1.63,.093,.32);
    float level=rainMip*width*(2.-width);
    vec3 scene=textureLod(rainProbe,direction,level).rgb;
    float power=dot(scene,vec3(.222,.671,.107));
    float openSky=smoothstep(.26,.741,power)*smoothstep(-.054,.196,direction.y);
    vec3 walls=min(scene,vec3(.94))*sceneGrade;
    sky=mix(sky,walls,close*(.857-.851*openSky));
  }
  return sky;
}
float rainDepth(vec2 uv){
  // Compare unfiltered depths. Bilinear interpolation at a fence post
  // would invent a solid wall between the fence and a distant building.
  ivec2 size=textureSize(rainImage,0);
  float z=texelFetch(rainImage,clamp(ivec2(uv*vec2(size)),ivec2(0),size-1),0).a;
  return z*z*360.;
}
vec2 rainProjection(vec3 v){
  return .5+(v.xy/v.z)/span;
}
vec3 rainRadiance(vec2 uv,float pixels,float incidence){
  // At oblique angles the footprint of an isotropic water facet is
  // compressed across the plane of incidence. Keep its long axis on
  // screen, so a reflected column of light keeps its narrow profile.
  float level=clamp(log2(max(1.,pixels)),0.,6.);
  #if SAMPLES>6
    float along=1.-smoothstep(.38,.94,incidence);
    level=max(0.,level-along*.904);
    if(level>.47&&along>.03){
      vec2 offset=vec2(0.,pixels*.332*along/rainExtent.y);
      return .274*(textureLod(rainImage,uv-offset,level).rgb+
                   textureLod(rainImage,uv+offset,level).rgb)
             +.452*textureLod(rainImage,uv,level).rgb;
    }
  #endif
  return textureLod(rainImage,uv,level).rgb;
}
vec4 rainRay(vec3 eye,vec3 dir,float rough,float jitter,float incidence,bool skyline){
  // Reflections use the entire frame even when photographing a small
  // tile. Widen the footprint with distance and with surface roughness.
  vec3 v=transpose(mat3(eyeToWorld))*dir;
  v.z=-v.z;
  float lo=.014;
  float hi=(.172+.018*eye.z)*(.972+.056*jitter);
  vec4 hit=vec4(0.);
  float density=rough*rainExtent.y/max(.1,span.y);
  // Clip in homogeneous coordinates. Discarding a whole march step at
  // the border would leave conspicuous stairs across a continuous light.
  vec2 bound=span*.4987;
  vec2 side=sign(v.xy*eye.z-eye.xy*v.z);
  vec2 limit=(eye.z*bound-side*eye.xy)/max(vec2(.0001),side*v.xy-bound*v.z);
  float last=min(limit.x,limit.y);
  if(last<=lo)return hit;
  for(int i=0;i<
  #if SAMPLES>6
    14
  #else
    9
  #endif
    ;i++){
    hi=min(hi,last);
    vec3 q=eye+v*hi;
    if(q.z<.12)break;
    vec2 uv=rainProjection(q);
    float dz=q.z-rainDepth(uv);
    if(dz>0.){
      // Refine the intersection so a light, roofline or tree trunk
      // stays registered to the scene as the eye moves past it.
      for(int j=0;j<(skyline?4:6);j++){
        float mid=.5*(lo+hi);
        vec3 m=eye+v*mid;
        if(m.z>rainDepth(rainProjection(m)))hi=mid;
        else lo=mid;
      }
      q=eye+v*hi;
      uv=rainProjection(q);
      float z=rainDepth(uv);
      float width=.167+.024*q.z;
      float valid=1.-smoothstep(width,2.1*width,q.z-z);
      valid*=smoothstep(.08,.294,hi);
      valid*=1.-smoothstep(.423,.496,max(abs(uv.x-.5),abs(uv.y-.5)));
      if(valid>.001){
        float footprint=hi*density/max(.1,q.z);
        hit=vec4(rainRadiance(uv,footprint,incidence),valid);
        if(valid>.995)return hit;
      }
      break;
    }
    if(hi>=last)break;
    lo=hi;
    hi=hi*1.392+.163;
  }
  // Leaves, latticework and roof edges introduce depth discontinuities.
  // Anchor a second, wider estimate to the visible skyline instead of
  // abruptly cutting back to an eye-centred probe at every such edge.
  if(!skyline||v.z<.16)return hit;
  vec2 farUV=rainProjection(eye+v*168.);
  float edge=max(abs(farUV.x-.5),abs(farUV.y-.5));
  if(edge>.495)return hit;
  float level=clamp(log2(max(1.,density)),2.15,6.);
  float encoded=textureLod(rainImage,farUV,level).a;
  float farDepth=360.*encoded*encoded;
  float farConfidence=smoothstep(eye.z+1.,eye.z*1.44+4.,farDepth);
  farConfidence*=(1.-smoothstep(.406,.495,edge))*(1.-hit.a)*.839;
  if(farConfidence<.001)return hit;
  float stepM=clamp((farDepth-eye.z)/v.z,4.,168.);
  vec2 parallax=rainProjection(eye+v*stepM);
  vec3 farColour=textureLod(rainImage,parallax,level).rgb;
  return vec4((hit.rgb*hit.a+farColour*farConfidence)/(hit.a+farConfidence),
              hit.a+farConfidence);
}
// The sealed stone of a platform or passenger hall has a broad specular
// lobe. Use only reflections actually visible inside the building.
vec3 stoneSurface(vec3 incoming,vec3 p,float jitter){
  float reach=length(p);
  if(reach>48.||reach<.08)return incoming;
  vec3 N=rainNormal(p);
  if(N.y<.952)return incoming;
  vec3 ray=mat3(eyeToWorld)*vec3(p.xy,-p.z);
  vec3 world=eyeToWorld[3].xyz+ray;
  float grain=rainNoise(world.xz*7.923);
  float rough=.029+.021*grain;
  N=normalize(mix(N,vec3(0.,1.,0.),.372));
  vec3 incident=ray/reach;
  float incidence=clamp(-dot(incident,N),.003,1.);
  vec3 bias=transpose(mat3(eyeToWorld))*N;
  // Broad polished-stone highlights need stable registration to the
  // thin, bright ceiling panels. Keep the march nearly deterministic.
  vec4 hit=rainRay(p+vec3(bias.xy,-bias.z)*(.013+.002*p.z),
                   reflect(incident,N),rough,mix(.5,jitter,.032),incidence,false);
  float energy=dot(hit.rgb,vec3(.213,.715,.072));
  float bright=smoothstep(.355,1.07,energy);
  float glaze=.078+.233*pow(1.-incidence,3.3);
  float fade=1.-smoothstep(17.,48.,reach);
  return mix(incoming,hit.rgb*(1.+.55*bright),hit.a*glaze*fade);
}
vec3 wetSurface(vec3 incoming,vec3 p,float mark,float jitter){
  if(mark<.296||mark>.516)return incoming;
  float reach=length(p);
  bool roof=mark>.409;
  bool paving=mark>.344&&mark<.409;
  vec3 N=rainNormal(p);
  if(N.y<.2)return incoming;
  vec3 ray=mat3(eyeToWorld)*vec3(p.xy,-p.z);
  vec3 world=eyeToWorld[3].xyz+ray;
  vec3 site=shelter(world);
  float cover=site.x;
  float amount=wetness*(1.-.911*cover)*smoothstep(.231,.816,N.y);
  // Leaves intercept much of the first shower. Prolonged rain
  // saturates the crown and drips onto the same ground beneath.
  amount*=1.-site.y*(.309-.255*wetness);
  if(amount<.006)return incoming;
  float organic=roof?.206:paving?.302:.493;
  float grain=rainNoise(world.xz*vec2(3.827,4.556));
  vec3 road=incoming*(1.-vec3(1.,.979,.959)*amount*(organic+.176*(grain-.5)));
  float nearFade=1.-smoothstep(92.,263.,reach);
  if(nearFade<=.001)return road;
  float close=1.-smoothstep(16.,43.,reach);
  vec2 pitch=pixel*region.zw*span;
  float pixelM=max(pitch.x,pitch.y)*p.z;
  float pool=roof?0.:wetPile(world,N)*(1.-cover)*(paving?.637:1.);
  if(!roof){
    float channel=smoothstep(.238,.956,wetness)*smoothstep(.987,.998,N.y)*(1.-cover);
    pool=mix(pool,step(0.,site.z),channel*abs(site.z)*.814);
  }
  vec3 rings=vec3(0.);
  if(pixelM<.028&&rainLevel>.01&&close>.001&&!roof&&cover<.951){
    vec2 a=world.xz;
    mat2 r=mat2(.6,.8,-.8,.6);
    vec2 sight=-ray.xz/max(.316,length(ray.xz));
    rings=poolRipple(a,weatherTime,pixelM,sight);
    vec3 second=poolRipple(r*a*1.478,weatherTime+7.211,pixelM*1.478,r*sight);
    rings+=vec3(transpose(r)*second.xy,second.z)*.57;
    rings*=(1.-cover)*(1.-.362*site.y);
  }
  // Exposed chipseal retains a rough film on the high points. In
  // depressions it fills to a nearly level Fresnel surface.
  float tilt=clamp(-dot(ray/reach,N),.08,1.);
  float irregular=1.-smoothstep(.003,.041,pixelM/tilt);
  vec2 pores=vec2(rainNoise(world.xz*29.24),rainNoise(world.zx*32.1+.27))-.5;
  vec2 glint=pores*mix(.039,.006,pool)*irregular;
  vec2 swell=vec2(rainNoise(world.xz*5.34),rainNoise(world.zx*4.75))-.5;
  glint+=swell*mix(.029,.00394,pool)*(1.-smoothstep(.018,.187,pixelM/tilt));
  glint+=rings.xy*mix(.019,.114,pool);
  N=mix(N,vec3(0.,1.,0.),pool*.835);
  N=normalize(N+vec3(glint.x,0.,glint.y));
  vec3 incident=ray/max(reach,.001);
  float incidence=clamp(-dot(incident,N),.001,1.);
  vec3 bounce=reflect(incident,N);
  float rough=mix(roof?.067:paving?.093:.062,.0061,pool);
  rough*=1.+.32*(grain-.5);
  vec3 sky=wetSurround(bounce,rough,close);
  if(close>.001&&rainExtent.x>0.){
    vec3 bias=transpose(mat3(eyeToWorld))*N;
    vec4 probe=rainRay(p+vec3(bias.xy,-bias.z)*(.012+.0027*p.z),bounce,rough,jitter,incidence,true);
    sky=mix(sky,probe.rgb,close*probe.a);
  }
  float fresnel=.0204+.9796*pow(1.-incidence,5.);
  float water=mix(roof?.481:paving?.607:.764,.982,pool)*amount;
  float reflection=water*nearFade*(.036+fresnel*.924);
  road=mix(road,sky,reflection);
  float needle=rings.z*(.007+.067*pool)*amount;
  return road+vec3(.789,.931,1.)*needle*sceneGrade;
}
`

// Retain a single full-frame irradiance/depth pyramid. Besides filtering
// rough reflections this lets every offline film tile see the same light
// sources, including those outside that tile's guard band.
export function rainCache(view,quality){
  const {renderer,weather}=view
  const uniforms={rainImage:{value:null},rainExtent:{value:new T.Vector2()},
    rainProbe:{value:null},rainMip:{value:0},stationGloss:{value:false}}
  const shader=new T.ShaderMaterial({
    uniforms:{source:view.uniforms.frame,zMap:view.uniforms.depth,clip:view.uniforms.clip,
      sceneGrade:weather.sceneGrade,lampField:view.uniforms.lampField??{value:null},
      lampPower:view.uniforms.lampPower??{value:0}},
    depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 uv0;
      void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      ${depthGLSL}
      varying vec2 uv0;
      uniform sampler2D source;
      uniform highp sampler2D zMap;
      uniform sampler2D lampField;
      uniform float lampPower;
      uniform vec2 clip;
      uniform vec3 sceneGrade;
      void main(){
        float z=texture2D(zMap,uv0).r;
        float depth=viewDistanceAt(z,clip);
        vec4 value=texture2D(source,uv0);
        vec3 colour=value.rgb;
        if(abs(value.a-.775)>.029&&depth<clip.y*.999)colour*=sceneGrade;
        if(lampPower>.001)colour+=texture2D(lampField,uv0).rgb*lampPower;
        if(any(isnan(colour))||any(isinf(colour)))colour=vec3(0.);
        gl_FragColor=vec4(clamp(colour,vec3(0.),vec3(8.)),min(1.,sqrt(depth/360.)));
      }`
  })
  const quad=new FullScreenQuad(shader)
  const buffer=new T.WebGLRenderTarget(1,1,{
    type:view.info.hdr?T.HalfFloatType:T.UnsignedByteType,
    depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  })
  function capture(film){
    if(film)return
    const {x,y,z}=view.camera.position
    const polished=!!view.region&&(nearPolishedStation(x,y,z)||nearAirportFloor(x,y,z,view.region.toRegion)||
      nearWharfFloor(x,y,z,view.region.toRegion)||nearGlennFloor(x,y,z,view.region.toRegion))
    uniforms.stationGloss.value=polished
    if(!polished&&(weather.weatherMode.value<.5||weather.wetness.value<=.001))return
    const old=renderer.getRenderTarget()
    if(!old)return
    const source=view.scene.environment
    const probe=source?.isCubeTexture?source:null
    uniforms.rainProbe.value=probe
    uniforms.rainMip.value=probe?Math.log2(probe.image?.[0]?.width||256):0
    const scale=Math.min(1,[690,1296,1920][quality]/Math.max(old.width,old.height))
    const w=Math.max(1,Math.round(old.width*scale)),h=Math.max(1,Math.round(old.height*scale))
    buffer.setSize(w,h)
    try{
      renderer.setRenderTarget(buffer)
      quad.render(renderer)
    }finally{renderer.setRenderTarget(old)}
    uniforms.rainImage.value=buffer.texture
    uniforms.rainExtent.value.set(w,h)
  }
  return {uniforms,capture}
}
