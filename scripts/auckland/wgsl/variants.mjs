// Exercise the real material factories and pass selection without a GPU.
// Node 22.15+ supports the registerHooks loader used for the texture stubs.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {join} from 'node:path'
import {programName,variantName} from '../../../src/webgpu/selection.js'
import {createLibrary} from '../../../src/wgsl/index.js'
import {surfaces} from '../../../src/wgsl/surfaces/index.js'
import {passes} from '../../../src/wgsl/passes.js'

// The sweep calls the same selectors as a normal walk. --out is an
// optional inspection dump. No part of it is needed to run or publish.
const {values:{out,audit}}=parseArgs({options:{
  out:{type:'string'},audit:{type:'string'},verify:{type:'boolean'}
}})
const root=process.cwd()
const library=createLibrary()
const stages=new Map(),used=new Set(),usedPasses=new Set()

function register(stage,kind){
  if(stages.has(stage))return stages.get(stage)
  const id=stages.size
  if(!stage.code.includes('@'+kind)||!/\bfn\s+main\s*\(/.test(stage.code)){
    throw Error('Missing '+kind+' entry')
  }
  stages.set(stage,id)
  return id
}
const pathInRepo=path=>pathToFileURL(join(root,path)).href
const load=path=>import(pathInRepo(path))
const city=name=>load('src/auckland/'+name+'.js')

// Material creation uses drawing helpers and texture loaders. Only the
// presence of a map and its Three properties enter the program parameters.
const dummyImage={width:512,height:512,naturalWidth:512,naturalHeight:512}
function makeCanvas(){
  const canvas={...dummyImage,style:{}}
  const blankData=(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)})
  const gradient={addColorStop(){}}
  const ctx=new Proxy({
    canvas,measureText(text){return {width:8*String(text).length}},
    getImageData(x,y,w,h){return blankData(w,h)},
    createImageData:blankData,createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
    createConicGradient:()=>gradient,createPattern:()=>({setTransform(){}})
  },{get:(target,key)=>target[key]??(()=>{})})
  canvas.getContext=()=>ctx
  return canvas
}
globalThis.location=new URL('file:///index.html')
globalThis.window=globalThis
globalThis.document={baseURI:location.href,createElement:makeCanvas,createElementNS:makeCanvas}
globalThis.OffscreenCanvas=class{constructor(w,h){return {...makeCanvas(),width:w,height:h}}}
globalThis.Image=class{constructor(){return {...dummyImage,style:{}}}}
globalThis.Path2D=class{constructor(){return new Proxy({},{get:()=>()=>{}})}}
globalThis.matchMedia=()=>({matches:false})
globalThis.fetch=async url=>{throw Error('Unexpected network request '+url)}

// Expose the scene's internal factories only to this verification process.
const factories={
  marina:'materials', 'station-displays':'batch', commuters:'coating',
  horizon:'materials','rain-cover':'groundMask',
  ground:'surface', 'ferry-wake':'material', 'night-lamps':'projectors'
}
registerHooks({
  load(url,context,nextLoad){
    if(url.endsWith('/src/skylight.js')){
      return {format:'module',shortCircuit:true,source:'export async function daylight(){return null}'}
    }
    const module=nextLoad(url,context)
    let extra
    if(url.endsWith('/src/auckland/harbour.js')){
      const source=Buffer.from(module.source).toString('utf8')
      if(!source.includes('return crossingGeometry(mat)'))throw Error('Unexpected crossing factory')
      return {...module,source:source.replace('return crossingGeometry(mat)','return mat')+'\nexport {buildCrossing as materialFactory}\n'}
    }
    if(url.endsWith('/src/auckland/vegetation-distance.js')){
      // Only the two material constructors are needed. Stop before starting
      // the seasonal and regional data requests.
      const source=Buffer.from(module.source).toString('utf8')
      if(!source.includes('this.waiting=[]'))throw Error('Unexpected treeline constructor')
      return {...module,source:source.replace('this.waiting=[]','return')}
    }
    if(url.endsWith('/src/render.js')){
      // Run the real pass constructors with a CPU sink. It only receives
      // output sizes and uniforms and never requests a graphics context.
      const source=Buffer.from(module.source).toString('utf8')
      if(!source.includes('new T.WebGLRenderer('))throw Error('Unexpected renderer constructor')
      return {...module,source:source.replace('new T.WebGLRenderer(','gpu.createRenderer(')}
    }
    if(url.endsWith('/vendor/three/three.module.js')){
      extra='WGSLPrograms, _getCubemapMaterial, _getGGXMaterial, _getIntegrationMaterial'
    }else if(url.endsWith('/src/photograph.js')){
      extra='pass, focusDistance'
    }else{
      const file=/\/src\/auckland\/([\w-]+)\.js$/.exec(url)
      if(file&&Object.hasOwn(factories,file[1]))extra=factories[file[1]]+' as materialFactory'
    }
    if(!extra)return module
    return {...module,source:Buffer.from(module.source).toString('utf8')+'\nexport {'+extra+'}\n'}
  }
})
const T=await load('vendor/three/three.module.js')
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture(dummyImage)
T.ImageLoader.prototype.loadAsync=async()=>dummyImage
T.TextureLoader.prototype.load=function(url,cb){
  const texture=new T.Texture(dummyImage)
  cb?.(texture)
  return texture
}
const {materials,sunDir}=await load('src/materials.js')
const {weatherUniforms}=await city('weather-uniforms')
const {cityMaterials}=await city('materials')
const {daylight,regionalSun}=await city('daylight')
const {rainMaterials}=await city('rain-tags')
const {paneWeather}=await city('rain-glass')

const {trainMaterial}=await city('train-surface')
const {railShadow}=await city('train-contact')
const {materialFactory:marina}=await city('marina')
const {materialFactory:departures}=await city('station-displays')
const {materialFactory:coating}=await city('commuters')
const {vesselPaint}=await city('vessels')

const {materialFactory:ground,detailSurface}=await city('ground')
const {materialFactory:projectors}=await city('night-lamps')
const {linkPaint,linkSigns}=await city('seaway-finish')
const {materialFactory:wash,FerryWash}=await city('ferry-wake')
const {FerrySpray}=await city('ferry-spray')
const {jetMesh}=await city('vegetation-spray')
const {contactMesh}=await city('vegetation-contact-mesh')
const {inlandReflection}=await city('vegetation-pond-reflection')
const {conductorShadow}=await city('conductor-shadow')
const {contact}=await city('contact')
const {walkingContact}=await city('walking-contact')
const {starLight}=await city('sky-weather-stars')
const {exposureMeter}=await load('src/exposure.js')
const {procedural}=await import('./procedural.mjs')

const renderer={
  getRenderTarget:()=>({}),
  extensions:{has:name=>name==='EXT_color_buffer_float'},
  shadowMap:{enabled:true,type:T.PCFShadowMap},
  state:{buffers:{depth:{getReversed:()=>false}}},
  toneMapping:T.NoToneMapping,outputColorSpace:T.SRGBColorSpace
}
// render.js swaps the solar light during the district shadow pass. Only
// one directional light is in the scene at any one time.
const lights={
  sun:[],directional:[{}],directionalShadowMap:[{}],hemi:[{}],
  point:[],pointShadowMap:[],spot:[],spotLightMap:[],spotShadowMap:[],
  rectArea:[],sunShadowMap:[],numSpotLightShadowsWithMaps:0,numLightProbes:0
}
const unlit=Object.fromEntries(Object.entries(lights).map(([k,v])=>[k,Array.isArray(v)?[]:0]))
const capabilities={precision:'highp',getMaxPrecision:()=> 'highp',logarithmicDepthBuffer:false}
const programs=T.WGSLPrograms(renderer,{get:env=>env},renderer.extensions,capabilities,{},
  {numPlanes:0,numIntersection:0})
const geometry=new T.BufferGeometry()
for(const [name,size] of [['uv',2],['normal',3],['position',3],['color',3]]){
  geometry.setAttribute(name,new T.BufferAttribute(new Float32Array(3*size),size))
}

const report=[]
const keys=new Map()
// A regular mesh, a train instance with no colour, or a colour-tinted
// instance each has a different input signature.
const plain=0,instance=1,tinted=2
function recipe(scene,quality,relief){
  function compile(id,material,instanced=plain,g=geometry,noLights=false){
    const object={geometry:g}
    if(instanced)Object.assign(object,{
      isInstancedMesh:true,instanceColor:instanced===tinted?{}:null,morphTexture:null
    })
    const params=programs.getParameters(material,noLights?unlit:lights,
      noLights?[]:[{}],noLights?{}:scene,object,[])
    const cacheKey=programs.getProgramCacheKey(params)
    params.uniforms=programs.getUniforms(material)
    material.onBeforeCompile(params,renderer)
    const name=programName(params),variant=variantName(params)
    const label=name+' | '+variant
    const group=quality+'|'+relief+'|'+cacheKey
    const first=keys.get(group)
    if(first&&first!==label)throw Error('Draw cache collision: '+first+' / '+label)
    keys.set(group,label)
    const {pair,key}=library.select(params)
    if(!pair)throw Error('Missing WGSL for '+id+' at q'+quality+' ('+key+')')
    used.add(key)
    if(params.wgslProgram)usedPasses.add(name)
    const vertex=register(pair[0],'vertex'),fragment=register(pair[1],'fragment')
    const textures=pair.flatMap(stage=>stage.textures)
    if(new Set(textures.map(x=>x.binding)).size!==textures.length)throw Error('Texture binding collision '+key)
    for(const stage of pair){
      if(stage.textures.length>16)throw Error('Too many sampled textures for '+key)
      if(stage.block?.byteLength>65536)throw Error('Oversize uniform block for '+key)
      const locations=stage.attributes.flatMap(a=>Array.from({length:a.count},(_,i)=>a.location+i))
      if(new Set(locations).size!==locations.length||locations.some(i=>i>=16))throw Error('Bad vertex layout '+key)
    }
    report.push({name,variant,id,quality,relief,vertex,fragment})
  }
  function materialSources(id,m,instanced=plain,casts=true){
    // Transparent double-sided meshes use two ordered passes in Three.
    const side=m.side
    if(m.transparent&&side===T.DoubleSide&&!m.forceSinglePass){
      m.side=T.BackSide
      compile(id+'-back',m,instanced)
      m.side=T.FrontSide
    }
    compile(id,m,instanced)
    m.side=side
    if(!casts)return
    // Mirror the PCF overrides in WebGLShadowMap.getDepthMaterial.
    const depth=m.plantDepth||new T.MeshDepthMaterial()
    depth.side=m.shadowSide??[T.BackSide,T.FrontSide,T.DoubleSide][side]
    for(const key of ['map','alphaMap','displacementMap','alphaTest','displacementScale',
      'displacementBias','clipShadows','clippingPlanes','clipIntersection','wireframe']){
      depth[key]=m[key]
    }
    if(m.alphaToCoverage)depth.alphaTest=.5
    compile(id+'-depth',depth,instanced)
  }
  return {compile,materialSources}
}


async function assemble(quality,relief){
  // Match initialization order in main.js and Stream. Use empty uniform
  // payloads wherever the values cannot affect shader source.
  const scene=new T.Scene()
  const mat=await materials(scene,quality,()=>{},relief)
  mat.groundNormals=new T.DataArrayTexture()
  mat.weather=weatherUniforms(sunDir)
  mat.compact=true
  const catalogue=cityMaterials(mat,quality,{naturalWidth:512,naturalHeight:2560})
  mat.plantEye=new T.Vector3()
  mat.plantLens=new T.PerspectiveCamera()
  mat.plantQuality=quality
  daylight(mat,{...mat.weather})
  paneWeather(mat.weather,{},{})
  rainMaterials(mat)
  const probe=scene.environment=new T.CubeTexture()
  probe.isPMREMTexture=true
  for(let w=quality===2?512:256;w>=8;w/=2)probe.mipmaps.push({width:w,height:w})

  const {compile,materialSources}=recipe(scene,quality,relief)
  const sourceMesh=(id,m)=>compile(id,m.material,plain,m.geometry)
  // Several species share Three's program cache key. Assemble each
  // independently because SHADER_NAME depends on which species loads first.
  for(const [id,m] of Object.entries(catalogue)){
    if(!m?.isMaterial)continue
    const turf=['plantGrass','plantChip','plantDuff'].includes(id)
    materialSources(id,m,id.startsWith('tree')||turf?tinted:plain,!turf)
  }
  mat.ortho={at:()=>({})}
  detailSurface(mat)
  for(const [ridge,morph] of [[true,true],[true,false],[false,false]]){
    mat.surveyReach=ridge
    const horizon={ridge,mat:{inner:{ground:{uniforms:{}}}}}
    const mode=!ridge?'flat':morph?'morph':'edge'
    compile('ground-'+mode,ground({x:0,z:0},new T.Texture(),mat,horizon,morph))
  }
  // The remaining systems have no scanned surface relief switch.
  if(!relief&&quality)return
  const view={weather:mat.weather,scene,overview:mat.overview}
  await procedural({T,load,city,quality,renderer,view,mat,compile,materialSources})
  const texture=new T.Texture(dummyImage),labels={texture,network:texture}
  const glass=trainMaterial(view,labels,true)
  rainMaterials({weather:mat.weather,coachPane:glass})
  materialSources('trainBody',trainMaterial(view,labels,false),instance,false)
  materialSources('coachPane',glass,instance,false)
  const shadows=new T.Group()
  scene.add(shadows)
  railShadow(shadows)
  const railDepth=scene.children.at(-1)
  compile('train-contact',railDepth.material,instance,railDepth.geometry)
  sourceMesh('departures',departures(view,{x:0,z:0,yaw:0},null,[]).mesh)

  const marine=marina(view,mat)
  marine.marine=vesselPaint(view)
  marine.linkPaint=regionalSun(linkPaint(view),view.overview)
  marine.linkSigns=regionalSun(linkSigns(),view.overview)
  // prime() may compile a harbour block before the first rain.update().
  for(const id of ['ferryGlass','pierGlass']){
    materialSources('marina.'+id+'-before-rain',marine[id],plain,false)
  }
  rainMaterials({weather:mat.weather,ferryGlass:marine.ferryGlass,pierGlass:marine.pierGlass})
  for(const [id,m] of Object.entries(marine)){
    if(!m?.isMaterial)continue
    const mode=['carrier','marine'].includes(id)?tinted:plain
    materialSources('marina.'+id,m,mode,m.userData.casts!==false)
  }
  const {vesselCover}=await city('rain-vessel')
  vesselCover({...view,info:{},region:{marina:{mat:marine}}}).update(false)
  compile('deck-wet',marine.landing)
  compile('ropax-wet',marine.linkPaint)
  const car={map:texture,headlights:texture,info:{axles:[0,0],radius:1}}
  const pane=coating(mat,car,texture,true)
  rainMaterials({weather:mat.weather,windscreen:pane})
  materialSources('windscreen',pane,tinted,false)
  materialSources('vehicle',coating(mat,car,texture,false),tinted,false)
  // A setup pass can see the fleet before rain.js binds its pane inputs.
  materialSources('coachPane-before-rain',trainMaterial(view,labels,true),instance,false)
  materialSources('windscreen-before-rain',coating(mat,car,texture,true),tinted,false)
  materialSources('marina.ferryStatic',vesselPaint(view),plain,false)
  const roots=new T.Group()
  scene.add(roots)
  contact(roots)
  const carShade=scene.children.at(-1)
  compile('car-contact',carShade.material,instance,carShade.geometry)
  const footprints=walkingContact(roots)
  const soles=scene.children.at(-1)
  compile('walker-contact',soles.material,instance,soles.geometry)
  footprints.dispose()

  if(quality===1){
    // Preserve historical initialization keys emitted by imported views
    // before the probe was selected for the first shadow pass.
    const save=scene.environment
    scene.environment=null
    compile('vehicle-startup',coating(mat,car,texture,false),tinted)
    compile('mooring-startup',marine.marine,tinted)
    scene.environment=save
  }
  // Exposure uses a different quantizer for byte and half-float frames.
  // The two reductions see an unlit full-screen quad, with no scene lights.
  if(quality===1&&relief){
    for(const [mode,type] of [['hdr',T.HalfFloatType],['byte',T.UnsignedByteType]]){
      const frame={texture:{type}}
      const sink={setRenderTarget(){},render(mesh){
        const pass=mesh.material.uniforms.older?'adapt':'read'
        compile('meter-'+mode+'-'+pass,mesh.material,plain,mesh.geometry,true)
      }}
      exposureMeter(sink,frame,{}).measure(mat.plantLens,.016,0)
    }
  }

  // The catalogue loads only after dark. Its binary contents never enter
  // the shader source. Mount one dummy direction synchronously for Node.
  if(quality===1&&relief){
    const inputs=weatherUniforms(sunDir)
    inputs.weatherMode.value=1
    inputs.sunVector.value.set(0,-1,0)
    const climate={site:{s:0,c:1,sl:0,cl:1},data:{sidereal:0}}
    const load=T.FileLoader.prototype.load
    const stars=starLight({scene,climate},inputs,'')
    try{
      T.FileLoader.prototype.load=(url,done)=>done(new ArrayBuffer(6))
      stars.update()
      const mesh=scene.getObjectByName('Southern stars')
      if(!mesh?.geometry.isInstancedBufferGeometry)throw Error('Expected instanced star sprites')
      sourceMesh('stars',mesh)
    }finally{
      T.FileLoader.prototype.load=load
      stars.dispose()
    }
  }
  const positionOnly=new T.BufferGeometry().setAttribute('position',geometry.getAttribute('position'))
  compile('pond',inlandReflection({},{}).material,plain,positionOnly)
  const contactShape=contactMesh({data:new Float32Array(16)},mat)
  sourceMesh('canopy-contact',contactShape)
  compile('canopy-contact-normal',contactShape.material)
  sourceMesh('spray',jetMesh({data:new Float32Array(8)},mat))
  const water=new T.Scene()
  const uniforms={spectrum:{value:texture},isChoppy:{value:1},time:{value:0}}
  water.add(new T.Mesh(geometry,new T.ShaderMaterial({uniforms})))
  const ferry=new FerryWash(roots,{...view,scene:water},quality)
  ferry.mat=wash(ferry.view)
  ferry.reserve(1)
  sourceMesh('ferry-wash',ferry.mesh)
  sourceMesh('ferry-spray',new FerrySpray(roots,quality,uniforms).mesh)
  const cables=new T.Mesh(geometry,mat.conductor)
  conductorShadow(cables)
  cables.customDepthMaterial.side=mat.conductor.shadowSide??
    [T.BackSide,T.FrontSide,T.DoubleSide][mat.conductor.side]
  compile('conductor-shadow',cables.customDepthMaterial)

  // The independent lamp and vehicle depth passes render a separate
  // scene. Test the unlit inputs as well.
  for(const mode of [instance,tinted]){
    const depth=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
    compile('vehicle-shadow',depth,mode,geometry,true)
  }
  for(const mode of [plain,tinted])for(const masked of [false,true]){
    const depth=new T.MeshDepthMaterial({
      map:masked?texture:null,alphaTest:masked?.49:0,side:T.DoubleSide,colorWrite:false
    })
    compile('lamp-depth',depth,mode,geometry,true)
  }
  for(const enabled of quality?[true,false]:[false]){
    location.search=enabled?'':'?lampShadows=0'
    const lampScene=new T.Scene()
    const sink={...renderer,setRenderTarget(){},clear(){},render(group){
      for(const [i,mesh] of group.children.entries()){
        compile('lamp-'+(mesh.name||i),mesh.material,plain,mesh.geometry,true)
      }
    }}
    const rig=projectors({...view,renderer:sink,scene:lampScene,info:{hdr:true},uniforms:{}},quality,{})
    rig.render({width:1,height:1},mat.plantLens)
    for(const mesh of lampScene.children)sourceMesh('lamp-reflections',mesh)
    rig.dispose()
  }
  location.search=''
  const distant=new T.ShaderMaterial({
    wgslProgram:'night-lamps/distance',defines:{LAMP_STEPS:0},
    depthWrite:false,depthTest:false,transparent:true,side:T.FrontSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,toneMapped:false
  })
  compile('lamp-distant',distant,plain,positionOnly,true)
}

for(const [quality,relief] of [[1,true],[2,true],[0,false],[1,false],[2,false]]){
  await assemble(quality,relief)
}


for(const name of Object.keys(passes)){
  if(!usedPasses.has(name))throw Error('Unreachable WGSL pass '+name)
}
for(const [name,variants] of Object.entries(surfaces)){
  for(const variant of Object.keys(variants)){
    if(!used.has(name+' | '+variant))throw Error('Unreachable surface '+name+' '+variant)
  }
}
if(out){
  mkdirSync(out,{recursive:true})
  const manifest=[]
  for(const [stage,id] of stages){
    const {code,...layout}=stage
    const filename=id+(code.includes('@vertex')?'.vert.wgsl':'.frag.wgsl')
    writeFileSync(join(out,filename),code.trim()+'\n')
    manifest.push({filename,...layout})
  }
  writeFileSync(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n')
}
if(audit)writeFileSync(audit,JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({recipes:report.length,passes:usedPasses.size,surfaces:Object.keys(surfaces).length,
  variants:used.size,stages:stages.size}))
