import * as T from '../vendor/three/three.module.js'

// Alpha carries a filtered reciprocal distance in the resolved cubemap.
// The other components stay scene-linear so PMREM still sees real radiance.
// Reflections use this same texture unit, including on 16-sampler hardware.
export const probeOrigin={value:new T.Vector3()}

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
    wgslProgram:'reflections/street',
    side:T.BackSide,blending:T.NoBlending,depthTest:false,depthWrite:false,
    uniforms:{radiance:{value:source.texture},depthMap:{value:source.depthTexture},
      limits:{value:new T.Vector2(near,far)}}
  })
  const box=new T.Mesh(new T.BoxGeometry(4,4,4),material)
  function resolve(){face.update(renderer,box)}
  return {camera,probe,resolve}
}
