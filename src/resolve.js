import * as T from '../vendor/three/three.module.js'
import {FullScreenQuad} from '../vendor/three/Pass.js'

const vertexShader=`varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`

function stage(uniforms,fragmentShader,defines={}){
  return new FullScreenQuad(new T.ShaderMaterial({
    uniforms,fragmentShader,vertexShader,defines,depthWrite:false,depthTest:false
  }))
}

// Keep the cleared depth distinct from distant terrain in every pass.
// Reassociating far * (1 - d) + d * near as far + d * (near - far)
// loses ~72 m at the 19.7 km clip on some GPUs. That can put the sky
// back inside the atmosphere, applying extinction a second time.
export const depthGLSL=`
float viewDistanceAt(float d,vec2 planes){
  if(d>=1.)return planes.y;
  return planes.y/(1.+(1.-d)*((planes.y-planes.x)/planes.x));
}`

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
  const present=stage({image:{value:null},acutance:{value:.533}},`
    varying vec2 uv0;
    uniform sampler2D image;
    uniform float acutance;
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
        c+=diff*acutance/(1.+5.34*abs(diff));
      #endif
      gl_FragColor=vec4(c,1.);
    }`,{QUALITY:quality})
  function update(input=source){
    prefilter.material.uniforms.image.value=input.texture
    light.setSize(Math.max(1,input.width>>1),Math.max(1,input.height>>1))
    renderer.setRenderTarget(light)
    prefilter.render(renderer)
  }
  function show(image,reconstruct){
    present.material.uniforms.acutance.value=reconstruct?0.843:.533
    present.material.uniforms.image.value=image
    present.render(renderer)
  }
  return {show,update,light}
}

// Keep the motion history on the display grid. The street pass can now
// alternate between lower-resolution samples without blurring the history
// through successive stretches, or discarding it every time we start moving.
export function reconstruction(uniforms,source){
  const offset={value:new T.Vector2()}
  const pass=stage({
    fresh:{value:source.texture},previous:uniforms.previous,
    offset,pixel:uniforms.pixel,span:uniforms.span,oldClipFromView:uniforms.oldClipFromView,
    reuse:{value:false}
  },`
    varying vec2 uv0;
    uniform sampler2D fresh;
    uniform sampler2D previous;
    uniform vec2 offset,pixel,span;
    uniform mat4 oldClipFromView;
    uniform bool reuse;
    // Approximated separable cubic. Use hardware filtering for the two
    // central weights. Four small negative lobes retain fine detail through
    // repeated fractional-pixel shifts without storing sharpened output.
    vec4 reproject(vec2 uv){
      vec2 size=vec2(textureSize(previous,0));
      vec2 p=uv*size-.5;
      vec2 f=fract(p);
      vec2 left=-.5*f*(1.-f)*(1.-f);
      vec2 right=-.5*f*f*(1.-f);
      vec2 centre=1.-left-right;
      vec2 t=f*(.5+f*(2.-1.5*f))/centre;
      vec2 base=floor(p)+.5;
      vec2 mid=(base+t)/size;
      vec4 root=texture2D(previous,mid);
      vec3 c=root.rgb*(centre.x*centre.y);
      c+=(texture2D(previous,vec2((base.x-1.)/size.x,mid.y)).rgb*left.x+
          texture2D(previous,vec2((base.x+2.)/size.x,mid.y)).rgb*right.x)*centre.y;
      c+=(texture2D(previous,vec2(mid.x,(base.y-1.)/size.y)).rgb*left.y+
          texture2D(previous,vec2(mid.x,(base.y+2.)/size.y)).rgb*right.y)*centre.x;
      return vec4(c/(centre.x+centre.y-centre.x*centre.y),root.a);
    }
    void main(){
      // The projection jitter locates each new sample relative to its
      // texel centre. Map the output pixel back into that shifted lattice.
      vec2 pos=uv0/pixel-.5-offset;
      vec2 f=fract(pos);
      vec2 uv=(floor(pos)+.5)*pixel;
      vec4 a=texture2D(fresh,uv);
      vec4 b=texture2D(fresh,uv+vec2(pixel.x,0.));
      vec4 c=texture2D(fresh,uv+vec2(0.,pixel.y));
      vec4 d=texture2D(fresh,uv+pixel);
      vec2 s=smoothstep(.06,.94,f);
      vec4 colour=mix(mix(a,b,s.x),mix(c,d,s.x),s.y);
      vec4 pick=f.y<.5?(f.x<.5?a:b):(f.x<.5?c:d);
      float code=pick.a;
      gl_FragColor=vec4(colour.rgb,code);
      if(!reuse||code<=0.)return;
      // Carry the foreground vector across both sides of a thin edge,
      // so details such as cables remain attached to the moving street.
      float nearest=min(min(a.a,b.a),min(c.a,d.a));
      float z=exp2(16.*(nearest>0.?nearest:code)-4.);
      vec4 last=oldClipFromView*vec4(vec3((uv0-.5)*span,-1.)*z,1.);
      if(last.w<=.06)return;
      vec2 lookup=.5+.5*last.xy/last.w;
      if(any(greaterThan(abs(lookup-.5),vec2(.49995))))return;
      vec4 prior=reproject(lookup);
      vec3 lo=min(min(a.rgb,b.rgb),min(c.rgb,d.rgb));
      vec3 hi=max(max(a.rgb,b.rgb),max(c.rgb,d.rgb));
      float error=abs(prior.a-min(1.,(log2(last.w)+4.)/16.));
      float depthSpread=abs(max(max(a.a,b.a),max(c.a,d.a))-nearest);
      float edge=smoothstep(.0044,.037,depthSpread);
      float border=smoothstep(.0028,.014,error)*(1.-.671*edge);
      float speed=length((lookup-uv0)/pixel);
      vec3 slack=.024+.239*(hi-lo);
      vec3 safe=clamp(prior.rgb,lo-slack,hi+slack);
      vec2 off=min(f,1.-f);
      float centre=exp(-10.*dot(off,off));
      float contribution=(.951-.225*centre)*(1.-.53*border)*(1.-smoothstep(72.,185.,speed));
      gl_FragColor=vec4(mix(colour.rgb,safe,contribution),code);
    }`)
  return function apply(renderer,canReuse,dx,dy){
    offset.value.set(dx,-dy)
    pass.material.uniforms.reuse.value=canReuse
    pass.render(renderer)
  }
}
