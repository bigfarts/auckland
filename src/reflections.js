import * as T from '../vendor/three/three.module.js'

// Alpha carries a filtered reciprocal distance in the resolved cubemap.
// The other components stay scene-linear so PMREM still sees real radiance.
// Reflections use this same texture unit, including on 16-sampler hardware.
export const probeOrigin={value:new T.Vector3()}
export const localReflection=`
  uniform vec3 probeOrigin;
  vec3 streetRay(vec3 direction,vec3 toEye,float lod){
    vec3 r=normalize(direction);
    vec3 delta=(cameraPosition-probeOrigin)-transpose(mat3(viewMatrix))*toEye;
    float reach=length(delta);
    // A single rolling probe has limited visibility around corners. At
    // distance, fade out the correction before missing geometry can smear.
    if(reach>=39.||reach<.015)return r;
    float along=dot(delta,r);
    vec3 perp=delta-r*along;
    float side2=dot(perp,perp);
    float l=clamp(lod+.55,.74,2.85);
    vec3 q=r;
    float confidence=1.-smoothstep(14.,39.,reach);
    // Solve for the intersection of the reflection ray with the surface
    // seen from the probe. Update its estimated radius along the new ray.
    // Fall back to the far field at silhouettes, occlusions and the sky.
    for(int i=0;i<2;i++){
      float invD=textureLod(reflectedStreet,q,l).a;
      float d=12./max(.0234,invD)-12.;
      float depth=sqrt(max(.001,d*d-side2));
      float trust=smoothstep(.08,1.75,depth-along)*
         smoothstep(.08,.56,depth/max(.05,d))*(1.-smoothstep(100.,305.,d));
      vec3 hit=normalize(r*depth+perp);
      float angle=smoothstep(.38,.92,dot(hit,r));
      q=normalize(mix(q,hit,trust*angle*(i==0?.89:.68)));
    }
    return normalize(mix(r,q,confidence));
  }
`

// One bad HDR value spreads into every rough reflection when the environment
// is convolved. Read texel centres without interpolation, repair isolated
// invalid samples, then build the mip chain once on the second cube. This
// runs only on a new probe, and keeps both the mirror and roughness paths
// finite without reading a frame back from the GPU.
export function streetCapture(renderer,quality,hdr){
  const n=quality===2?512:256
  const probe=new T.WebGLCubeRenderTarget(n,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:!hdr,
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  })
  if(!hdr)return {probe,camera:new T.CubeCamera(.245,480,probe),resolve(){}}
  const near=.245,far=480
  const source=new T.WebGLCubeRenderTarget(n,{
    depthTexture:new T.CubeDepthTexture(n),
    type:T.HalfFloatType,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter
  })
  const camera=new T.CubeCamera(near,far,source)
  const face=new T.CubeCamera(.5,8,probe)
  const material=new T.ShaderMaterial({
    side:T.BackSide,blending:T.NoBlending,depthTest:false,depthWrite:false,
    uniforms:{radiance:{value:source.texture},depthMap:{value:source.depthTexture},
      limits:{value:new T.Vector2(near,far)}},
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform samplerCube radiance,depthMap;
      uniform vec2 limits;
      varying vec3 direction;
      bool invalid(vec3 c){return any(isnan(c))||any(isinf(c));}
      void main(){
        vec3 a=dFdx(direction),b=dFdy(direction);
        vec3 c=textureLod(radiance,direction,0.).rgb;
        if(invalid(c)){
          c=vec3(0.);
          float count=0.;
          for(int i=0;i<4;i++){
            vec3 delta=i<2?a:b;
            vec3 neighbour=textureLod(radiance,direction+delta*(i%2==0?1.:-1.),0.).rgb;
            if(!invalid(neighbour)){c+=neighbour;count++;}
          }
          c=count>0.?c/count:vec3(.04,.047,.055);
        }
        float z=textureLod(depthMap,direction,0.).r;
        float axial=limits.x*limits.y/(limits.y+z*(limits.x-limits.y));
        vec3 axes=abs(normalize(direction));
        float d=axial/max(max(axes.x,axes.y),axes.z);
        gl_FragColor=vec4(clamp(c,vec3(0.),vec3(2048.)),12./(12.+d));
      }`
  })
  const box=new T.Mesh(new T.BoxGeometry(4,4,4),material)
  function resolve(){face.update(renderer,box)}
  return {camera,probe,resolve}
}
