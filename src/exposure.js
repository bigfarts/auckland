import * as T from '../vendor/three/three.module.js'
import {FullScreenQuad} from '../vendor/three/Pass.js'

// Encode gains up to two stops on both 8-bit and half-float hardware.
export const exposureRange=4

// A small logarithmic spot meter. Both reduction and exposure history stay
// on the GPU. The sky gets less weight than the surfaces someone is walking on.
const vertexShader=`varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
function stage(uniforms,fragmentShader){
  return new FullScreenQuad(new T.ShaderMaterial({uniforms,fragmentShader,vertexShader,depthTest:false,depthWrite:false}))
}
export function exposureMeter(renderer,frame,output,weather={},gpu){
  // A sequence of hardware mip reductions loses low-light precision
  // in 8 bits, especially as a thin edge passes through the meter.
  const type=frame.texture.type
  // Every multiple of 1/2048 from 0 to 1 is exact in binary16.
  const levels=type===T.UnsignedByteType?255:2048
  const meter=new T.WebGLRenderTarget(64,32,{type,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const read=stage({
    radiance:{value:frame.texture},zmap:{value:frame.depthTexture},
    sceneGrade:weather.sceneGrade??{value:new T.Vector3(1,1,1)},
    nightLevel:weather.nightLevel??{value:0}
  },`
    varying vec2 v;
    uniform sampler2D radiance;
    uniform sampler2D zmap;
    uniform vec3 sceneGrade;
    uniform float nightLevel;
    void main(){
      vec2 data=vec2(0.);
      // A lit interior compensates for the exterior grade before
      // tone mapping. Read its final radiance here. Otherwise the
      // meter sees the reciprocal night gain and darkens the room.
      vec3 fixtures=mix(vec3(1.),sceneGrade,smoothstep(0.,.754,nightLevel));
      for(int j=0;j<4;j++){
        vec2 p=v+vec2((j%2==0?-.25:.25)/64.,(j<2?-.25:.25)/32.);
        vec4 pixel=texture2D(radiance,p);
        // .6171875 survives 8-bit storage (157/255) and remains
        // distinct from .625 signs and small emitters (159/255).
        // The .27734375 floor code (71/255) refines .28125 polished
        // stone without changing its reflected-light response.
        if(abs(pixel.a-.6171875)<.00275||abs(pixel.a-.27734375)<.00165)pixel.rgb*=fixtures;
        float y=dot(pixel.rgb,vec3(.22,.71,.07));
        if(isnan(y)||isinf(y)||y<0.)continue;
        float pointWeight=(1.-.66*dot(p-.5,p-.5))*(1.-.86*smoothstep(.9986,.99999,texture2D(zmap,p).r));
        data+=pointWeight*vec2(clamp((log2(.012+y)+6.5)/8.,0.,1.),1.);
      }
      gl_FragColor=vec4(data*.25,0.,1.);
    }`)
  const ev=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false}))
  const u={
    older:{value:null},meter:{value:meter.texture},
    amount:{value:1},inverseLimit:{value:0}
  }
  const adapt=stage(u,`
    uniform sampler2D meter,older;
    uniform float amount,inverseLimit;
    void main(){
      vec2 m=textureLod(meter,vec2(.5),6.).xy;
      float logMean=m.x/max(.02,m.y)*8.-6.5;
      float target=clamp(.38*exp2(-.635*logMean),.835,2.055);
      // Allow another fraction of a stop under the awnings. Leave the
      // canopy and the calibrated daylight response unchanged above it.
      target+=1.515*smoothstep(4.46,5.94,-logMean);
      // Adapt in stops. A tree crossing the meter then has the same
      // response in both directions. A soft rate limit avoids one
      // sudden jump as the sunlit side comes into view.
      vec4 history=texture2D(older,vec2(.5));
      const float levels=${levels}.0;
      float prior=max(.83,(history.r+(history.b-.5)/levels)*${exposureRange}.0);
      float delta=log2(target/prior)*amount;
      float t=delta*inverseLimit;
      float stepEV=delta*inversesqrt(sqrt(1.+t*t*t*t));
      float encoded=prior*exp2(stepEV)/${exposureRange}.0;
      // Retain the rounding error between frames. Gradual changes can
      // otherwise stall short of the target on both supported formats.
      float quantized=floor(levels*encoded+.5);
      gl_FragColor=vec4(quantized/levels,exp2(logMean),.5+levels*encoded-quantized,1.);
    }`)
  let current=0,cutPending=true,revision=0
  const prev=new T.Vector3()
  function cut(){cutPending=true}
  function measure(camera,dt,sample){
    renderer.setRenderTarget(meter)
    read.render(renderer)
    // Normal flight can cover 10.32 m per frame with lift and boost.
    // Keep a distance fallback for skipped train and ferry journeys.
    const instant=cutPending||camera.position.distanceToSquared(prev)>144
    cutPending=false
    prev.copy(camera.position)
    u.older.value=ev[current].texture
    // Ease into the quicker settling passes when walking stops. Allow
    // immediate jumps between distant views and during the initial load.
    const seconds=Math.max(dt,.008)
    const rate=sample===0?3.9:sample===1?11.2:sample===2?14.9:17
    const limit=sample===0?Math.min(.123,1.35*seconds):
      Math.min(sample===1?.132:.148,.056+4.1*seconds)
    u.amount.value=instant?1:1-Math.exp(-seconds*rate)
    u.inverseLimit.value=instant?0:1/limit
    current=1-current
    renderer.setRenderTarget(ev[current])
    adapt.render(renderer)
    output.value=ev[current].texture
    revision++
  }
  // Leave normal adaptation entirely on the GPU. Diagnostic consumers
  // can poll the latest completed sample or await this frame explicitly.
  let latest={exposure:null,average:null},published=-1,pending
  async function sample(){
    const id=revision
    const half=type===T.HalfFloatType
    const data=half?new Uint16Array(4):new Uint8Array(4)
    await gpu.read(ev[current],0,0,1,1,data)
    const value=i=>half?T.DataUtils.fromHalfFloat(data[i]):data[i]/255
    const result={exposure:value(0)*exposureRange,average:value(1)}
    if(id>=published){latest=result;published=id}
    return result
  }
  function diagnostics(fresh=false){
    if(fresh)return sample()
    if(!pending&&published!==revision){
      pending=sample().catch(()=>{}).finally(()=>{pending=null})
    }
    return latest
  }
  return {measure,diagnostics,cut}
}
