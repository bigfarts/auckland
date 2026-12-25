// Build the actual camera, lens, solar and atmospheric passes on CPU.
// Register ShaderMaterial inputs only while a synchronous constructor runs.
// The hook does not modify any shader text, uniforms or compiled parameters.
function collect(T,create){
  const proto=T.ShaderMaterial.prototype
  const original=proto.setValues
  const captured=[]
  proto.setValues=function(values){
    original.call(this,values)
    if(this.isShaderMaterial&&values?.wgslProgram)captured.push(this)
  }
  try{create()}
  finally{delete proto.setValues}
  return captured
}

export async function procedural({T,load,city,quality,renderer,view,mat,compile,materialSources}){
  const {FullScreenQuad}=await load('vendor/three/Pass.js')
  const triangle=new FullScreenQuad()._mesh.geometry
  const {rendererFor}=await load('src/render.js')
  const {pass,focusDistance}=await load('src/photograph.js')
  const {createSky}=await city('sky-weather')
  const canvas={width:320,height:240}
  Object.assign(window,{innerWidth:canvas.width,innerHeight:canvas.height,devicePixelRatio:1})
  const sink={...renderer,shadowMap:{},setSize(){},setRenderTarget(){},render(){},compile(){},
    getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,
    MAX_COMBINED_TEXTURE_IMAGE_UNITS:35661,getParameter:id=>id===35661?32:undefined,
    capabilities:{maxTextureSize:8192},getDrawingBufferSize:v=>v.set(canvas.width,canvas.height)}
  const gpu={context:sink,createRenderer:()=>sink,hdr:true,stats:{},async read(){}}
  function flat(id,m,screen=false){
    const target=renderer.getRenderTarget
    if(screen)renderer.getRenderTarget=()=>null
    const geometry=id==='resolve'||id.startsWith('PMREM')?undefined:triangle
    try{compile(id,m,0,geometry,true)}
    finally{renderer.getRenderTarget=target}
  }
  let camera
  const cameraPasses=collect(T,()=>{camera=rendererFor(canvas,quality,gpu).camera})
  for(const [i,m] of cameraPasses.entries()){
    const u=m.uniforms
    const id=u.acutance?'present':u.image?'prefilter':u.fresh?'history':
      u.sun?'aperture':u.frame?'process':u.limits?'resolve':u.older?'adapt':u.zmap?'meter':m.name||'camera-'+i
    flat(id,m,id==='present')
  }
  if(quality===1){
    for(const factory of [T._getCubemapMaterial,T._getGGXMaterial,T._getIntegrationMaterial]){
      const m=factory()
      flat(m.name,m)
    }
    const photo=pass('photograph/develop',{})
    flat('photo-develop',photo.material)
    flat('photo-display',photo.material,true)
    await focusDistance({...sink,render:mesh=>flat('photo-focus',mesh.material)},gpu,{},camera)
  }
  const loadAsset=T.FileLoader.prototype.load
  const w=mat.weather,mode=w.weatherMode.value
  let sky
  try{
    T.FileLoader.prototype.load=()=>{}
    w.weatherMode.value=1
    const steps=collect(T,()=>{
      sky=createSky({...view,camera,gpu,renderer:sink,info:{hdr:true}},quality)
      sky.update(true)
    })
    // The dome has a sphere layout. Only the lookup passes use the screen triangle.
    const dome=view.scene.children.find(n=>n.renderOrder===100).material
    for(const [i,m] of steps.filter(m=>m!==dome).entries()){
      flat('sky-'+i,m)
    }
    compile('sky-dome',dome)
  }finally{
    T.FileLoader.prototype.load=loadAsset
    w.weatherMode.value=mode
    sky?.dispose()
  }

  // Region meshes share the directional lights. Depth captures use their
  // own empty scene. Normals and instancing determine vertex inputs.
  if(quality){
    const {lettering}=await city('lettering')
    for(const kind of ['vinyl','shop','backlit']){
      const group=new T.Group()
      lettering(group,mat,[['A',0,0,0,0,1,.3,0xffffff,0,kind]],0)
      const mesh=group.children[0]
      compile('sign-'+kind,mesh.material,0,mesh.geometry)
      mesh.geometry.dispose()
      mesh.material.map.dispose()
      mesh.material.dispose()
    }
    const {towerLights}=await city('night-lamps-landmarks')
    const set=towerLights(mat)
    for(const [key,m] of Object.entries(set))compile('tower-'+key,m)
    const {materialFactory:crossing}=await city('harbour')
    const bridge=crossing(mat,{})
    for(const [key,m] of Object.entries(bridge))if(m?.isMaterial){
      materialSources('bridge-'+key,m,0,false)
    }
  }
  if(quality!==1)return
  const {materialFactory:horizonMaterials}=await city('horizon')
  const {ridgeMesh}=await city('ridge-mesh')
  const {townMaterial}=await city('outlook-town')
  const {groveMaterials}=await city('outlook-canopy')
  const {CanopyDistance}=await city('vegetation-distance')
  const layers=horizonMaterials(new T.Vector3(),mat.weather)
  for(const key of ['inner','outer']){
    const layer=layers[key]
    compile('horizon-'+key+'-ground',layer.ground,0,triangle)
    compile('horizon-'+key+'-towers',layer.towers)
    compile('horizon-'+key+'-roads',layer.road,0,triangle)
  }
  compile('horizon-hills',layers.hills,0,triangle)
  const ridge={position:new Float32Array(3),index:new Uint16Array(3),
    normal:new Int8Array(3),albedo:new Uint8Array(3),substrate:new Uint8Array(3)}
  const horizon={mat:layers,near:new Map(),view,ortho:mat.ortho}
  const land=ridgeMesh({x:0,z:0,ridge},horizon,mat)
  compile('ridge',land.material,0,land.geometry)
  compile('city',townMaterial({}),0,triangle)
  const groves=groveMaterials({},100,false)
  compile('groves',groves.render,0,triangle)
  compile('groves-shadow',groves.cast,0,triangle,true)
  const forest=new CanopyDistance({groves},quality,()=>{})
  compile('forest',forest.local,0,triangle)
  compile('forest-ridge',forest.regional,0,triangle)
  const plain=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
  compile('plain-depth',plain,0,triangle,true)
  compile('normal-depth',plain,0,undefined,true)
  const {rainBasin}=await city('rain-basin')
  const {rainCache}=await city('rain-surface')
  const {materialFactory:groundMask}=await city('rain-cover')
  const {precipitation}=await city('rain-drops')
  const effects={...view,scene:new T.Scene(),camera,gpu,renderer:sink,uniforms:{},info:{hdr:true}}
  const basin=collect(T,()=>rainBasin(64,5,{},6))
  const cache=collect(T,()=>rainCache(effects,quality))
  flat('rain-basin',basin[0])
  flat('rain-cache',cache[0])
  compile('rain-ground',groundMask(null),0,undefined,true)
  precipitation(effects,quality,{}).update(true)
  for(const mesh of effects.scene.children){
    compile(mesh.name,mesh.material,0,mesh.geometry)
  }
  const {ocean}=await city('water')
  const saved=globalThis.Worker
  try{
    globalThis.Worker=class{postMessage(){}}
    effects.scene=view.scene
    const sea=collect(T,()=>ocean(effects,quality,{}))
    for(const m of sea.slice(0,2))compile(m.defines.SHALLOWS?'shallows':'ocean',m,0,triangle)
  }finally{
    if(saved)globalThis.Worker=saved
    else delete globalThis.Worker
  }

}
