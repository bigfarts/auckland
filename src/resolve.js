import * as T from '../vendor/three/three.module.js'
import {FullScreenQuad} from '../vendor/three/Pass.js'

const vertexShader=`varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`

function stage(uniforms,fragmentShader,defines={}){
  return new FullScreenQuad(new T.ShaderMaterial({
    uniforms,fragmentShader,vertexShader,defines,depthWrite:false,depthTest:false
  }))
}

export const filmCurve=`
uniform float twilightResponse;
// Low-angle front scatter can cover several stops in the same frame.
// Compress the upper shoulder gently, separating middle tones from
// shaded surfaces before display. Operate on luminance to preserve hue.
vec3 developLight(vec3 x){
  if(twilightResponse<=.0)return x;
  float y=dot(x,vec3(.213,.715,.072));
  float middle=smoothstep(.024,.149,y);
  float highlights=1.-smoothstep(.52,1.78,y);
  float lift=mix(.812,1.374,middle)*highlights+1.049*(1.-highlights);
  return x*mix(vec3(1.),lift*vec3(.986,1.073,1.058),twilightResponse);
}
vec3 curve(vec3 x){
  // A smooth shoulder preserves white timber and bright cloud texture.
  x=max(vec3(0.),developLight(x)-.0021);
  vec3 y=(x*(2.39*x+.142))/(x*(2.21*x+.85)+.227);
  float lum=dot(y,vec3(.2126,.7152,.0722));
  return mix(vec3(lum),y,.992);
}
// Match the calibrated dark and middle tones exactly. Extend the
// shoulder in linear light for the sky, sunlit leaves and car glints.
vec3 shoulder(vec3 col){
  vec3 h=max(developLight(col)-.42,vec3(0.));
  return 2.83*(h/(h+6.73))*(h/(h+1.342));
}`

// The neighbourhood in the newly shaded image bounds the previous sample.
// Compute the guard band on the *display* side of the film curve. Linear
// highlights would otherwise drag trails through the gaps between leaves.
export const temporalGLSL=`
uniform mat4 oldClipFromView;
uniform bool moving;
uniform bool extended;
float packDistance(float z){return clamp((log2(z)+4.)/16.,0.,1.);}
vec3 display(vec3 col){
  vec3 value=curve(col);
  if(extended)value+=shoulder(col);
  return pow(max(value,vec3(0.)),vec3(.45454545));
}
vec3 accumulate(vec3 p,vec3 color,vec3 gain,vec3 veil){
  vec4 prior=oldClipFromView*vec4(p.xy,-p.z,1.);
  if(prior.w<.06)return color;
  vec2 uv=.5+.5*prior.xy/prior.w;
  if(any(greaterThan(abs(uv-.5),vec2(.4999))))return color;
  vec4 old=texture2D(previous,uv);
  float expected=packDistance(prior.w);
  float depthError=abs(expected-old.a);
  float speed=length((uv-uv0)/pixel);
  // Interpolation between a branch edge and the sky is common. A weak
  // contribution at silhouettes reduces sparkles. Newly exposed areas use
  // almost entirely the current data.
  float amount=mix(.793,.19,smoothstep(.0027,.012,depthError));
  amount*=1.-smoothstep(36.,156.,speed);
  if(amount<=0.)return color;
  // Including the centre pixel in lo and hi leaves a margin of at least
  // .016 around it on all three axes, even before we inspect its neighbours.
  if(all(lessThanEqual(abs(old.rgb-color),vec3(.0159))))return mix(color,old.rgb,amount);
  vec3 lo=color,hi=color;
  for(int i=0;i<4;i++){
    vec2 d=i<2?vec2(i==0?1.:-1.,0.):vec2(0.,i==2?1.:-1.);
    vec3 sampleColor=display(texture2D(frame,uv0+pixel*d).rgb*gain+veil);
    lo=min(lo,sampleColor);
    hi=max(hi,sampleColor);
  }
  vec3 centre=(lo+hi)*.5;
  vec3 size=(hi-lo)*.52+.016;
  vec3 error=abs((old.rgb-centre)/size);
  float clipAmount=max(1.,max(max(error.r,error.g),error.b));
  vec3 clipped=centre+(old.rgb-centre)/clipAmount;
  return mix(color,clipped,amount);
}`

// Light scattered by the optics. Derive the source from visible HDR
// radiance, so a twig or a roof can occlude the bright disc of the sun.
export function optics(renderer,source,quality){
  const light=new T.WebGLRenderTarget(1,1,{
    depthBuffer:false,type:source.texture.type,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  })
  const prefilter=stage({image:{value:source.texture}},`
    varying vec2 uv0;
    uniform sampler2D image;
    void main(){
      // Prevent a non-finite material sample from spreading to neighbouring
      // pixels during highlight reduction. A half float tops out at 65504.
      vec3 c=texture2D(image,uv0).rgb;
      if(any(isnan(c))||any(isinf(c)))c=vec3(0.);
      c=clamp(c,vec3(0.),vec3(65504.));
      float l=dot(c,vec3(.21,.72,.07));
      float k=max(.0,l-.51);
      gl_FragColor=vec4(c*(k/(l+.26))/(1.+.073*k),1.);
    }`)
  const present=stage({image:{value:null}},`
    varying vec2 uv0;
    uniform sampler2D image;
    void main(){
      vec3 c=texture2D(image,uv0).rgb;
      #if QUALITY > 0
        vec2 pixel=1./vec2(textureSize(image,0));
        vec3 x=texture2D(image,uv0+pixel*vec2(1.,0.)).rgb+
               texture2D(image,uv0-pixel*vec2(1.,0.)).rgb;
        vec3 y=texture2D(image,uv0+pixel*vec2(0.,1.)).rgb+
               texture2D(image,uv0-pixel*vec2(0.,1.)).rgb;
        // Apply a restrained acutance correction after resolving the history.
        // It never feeds back into the next frame or into the OpenEXR.
        vec3 diff=c-(x+y)*.25;
        c+=diff*.533/(1.+5.34*abs(diff));
      #endif
      gl_FragColor=vec4(c,1.);
    }`,{QUALITY:quality})
  function update(input=source){
    prefilter.material.uniforms.image.value=input.texture
    light.setSize(Math.max(1,input.width>>1),Math.max(1,input.height>>1))
    renderer.setRenderTarget(light)
    prefilter.render(renderer)
  }
  function show(image){
    present.material.uniforms.image.value=image
    present.render(renderer)
  }
  return {show,update,light}
}
