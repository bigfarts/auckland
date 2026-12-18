// These uniforms always receive a DepthTexture in the city renderer.
// They sample the depth value itself, without a shadow comparison.
// Do this at publication so a walk doesn't require a full-frame copy
// into r32float, or lose distant geometry on unfilterable float devices.
const distanceMaps=new Set([
  'depth','zmap','zMap','lampDepth',  // camera, meter, rain and lamps
  'elevation',                      // top-down rain accumulation
  'reflectedDepth','depthMap'        // water and street cube camera
])

export function sampledDepth(source,textures){
  for(const spec of textures){
    const {name,kind}=spec
    if(!distanceMaps.has(name)||spec.depth||spec.comparison)continue
    const dim=kind==='sampler2D'?'2d':kind==='samplerCube'?'cube':null
    const tag='aku_'+name,texture=tag+'_tex'
    const declaration='var '+texture+': texture_'+dim+'<f32>;'
    const uses=source.split(texture).length-2
    if(!dim||!source.includes(declaration)||uses<1)
      throw Error('Unexpected depth declaration for '+name)
    // WGSL returns a scalar here. Preserve all four logical channels
    // of sampling a one-channel texture for the rest of the shader.
    const call=new RegExp('textureSample(Level)?\\('+texture+', '+tag+'_smp, ([^;\\n]+)\\);','g')
    let changed=0
    source=source.replace(declaration,'var '+texture+': texture_depth_'+dim+';')
      .replace(call,(match,explicit,args)=>{
        if(explicit){
          if(!args.endsWith(', 0f'))throw Error('Unexpected depth mip for '+name)
          args=args.slice(0,-4)+', 0i'
        }
        changed++
        return 'vec4f(textureSample'+(explicit||'')+'('+texture+', '+tag+'_smp, '+args+'), 0f, 0f, 1f);'
      })
    if(changed!==uses)throw Error('Unhandled depth access for '+name)
    spec.depth=true
  }
  return source
}
