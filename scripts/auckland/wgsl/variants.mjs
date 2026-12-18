// Offline source coverage for the Auckland material registry and dynamic
// layers. Node 22.15+ is needed for registerHooks. No DOM, WebGL context
// or GPU is created. Run from the project root, before build.py.
//
// node scripts/auckland/wgsl/variants.mjs --captures DIR --out EXTRA
import {registerHooks} from 'node:module'
import {parseArgs} from 'node:util'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync,renameSync} from 'node:fs'
import {resolve,join} from 'node:path'

const {values:options}=parseArgs({options:{
  root:{type:'string',default:process.cwd()},
  captures:{type:'string',multiple:true,default:[]},
  out:{type:'string'},
  audit:{type:'string'},
  verify:{type:'boolean'},
  library:{type:'string'},
  compiled:{type:'string'}
}})
if(!options.out&&!options.verify)throw Error('Specify --out EXTRA or --verify')
if(!options.verify&&(options.library||options.compiled))throw Error('Use --library and --compiled with --verify')
if(options.verify&&options.captures.length)throw Error('Verification requires the complete sweep, omit --captures')
const root=resolve(options.root),output=options.out&&resolve(options.out)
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

// Expose the existing pure source builders to this process only. Loading
// from the vendored release preserves its chunk whitespace and comments.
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
      extra='WebGLProgram, WebGLPrograms, _getCubemapMaterial, _getGGXMaterial, _getIntegrationMaterial'
    }else if(url.endsWith('/src/photograph.js')){
      extra='pass, develop, focusDistance'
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
const {distanceVertex,distanceFragment}=await city('night-lamps-distance')
const {linkPaint,linkSigns}=await city('seaway-finish')
const {materialFactory:wash,FerryWash}=await city('ferry-wake')
const {FerrySpray}=await city('ferry-spray')
const {jetMesh}=await city('vegetation-spray')
const {contactMesh}=await city('vegetation-contact-mesh')
const {inlandReflection}=await city('vegetation-pond-reflection')
const {conductorShadow}=await city('conductor-shadow')
const {contact}=await city('contact')
const {starLight}=await city('sky-weather-stars')
const {exposureMeter}=await load('src/exposure.js')
const {procedural}=await import('./procedural.mjs')

// Let Three assemble both stages, invoking the exact same material hooks
// that a draw uses. This sink collects text. build.py does all compilation.
const sourceSink={
  VERTEX_SHADER:'vert',FRAGMENT_SHADER:'frag',
  createProgram(){return {}},
  createShader(stage){return {stage}},
  compileShader(){},bindAttribLocation(){},linkProgram(){},
  attachShader(program,stage){program[stage.stage]=stage.code},
  shaderSource(shader,text){shader.code=text}
}
const renderer={
  getContext:()=>sourceSink,getRenderTarget:()=>({}),
  extensions:{has:name=>name==='EXT_color_buffer_float'},
  shadowMap:{enabled:true,type:T.PCFShadowMap},
  state:{buffers:{depth:{getReversed:()=>false}}},
  debug:{checkShaderErrors:false},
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
const programs=T.WebGLPrograms(renderer,{get:env=>env},renderer.extensions,capabilities,{},
  {numPlanes:0,numIntersection:0})
const geometry=new T.BufferGeometry()
for(const [name,size] of [['uv',2],['normal',3],['position',3],['color',3]]){
  geometry.setAttribute(name,new T.BufferAttribute(new Float32Array(3*size),size))
}

const stages=['vert','frag']
const stageCache=new Map()
function hash(source){
  if(stageCache.has(source))return stageCache.get(source)
  let h=2166136261
  for(let i=0;i<source.length;i++)h=Math.imul(h^source.charCodeAt(i),16777619)>>>0
  const key=h.toString(16).padStart(8,'0')
  stageCache.set(source,key)
  return key
}
const programsSeen=new Map()
function programKey(pair){
  const key=stages.map(stage=>hash(pair[stage])).join('-')
  const first=programsSeen.get(key)
  if(first&&stages.some(stage=>first[stage]!==pair[stage]))throw Error('Shader key collision '+key)
  programsSeen.set(key,pair)
  return key
}
const read=file=>JSON.parse(readFileSync(file,'utf8'))
const manifest=dir=>join(dir,'manifest.json')
function captures(input){
  const dir=resolve(input)
  if(dir===output)throw Error('Separate the output and capture folders')
  if(existsSync(manifest(dir)))return [dir]
  const dirs=readdirSync(dir).sort().map(name=>join(dir,name))
    .filter(d=>d!==output&&existsSync(manifest(d)))
  if(!dirs.length)throw Error('No capture manifests found under '+dir)
  return dirs
}

const captured=new Map(),missing=new Map(),report=[]
for(const folder of options.captures.flatMap(captures)){
  for(const [id] of read(manifest(folder))){
    if(typeof id!=='string'||!/^\d+$/.test(id))throw Error('Expected a numeric string ID in '+folder)
    const source=Object.fromEntries(stages.map(stage=>[
      stage,readFileSync(join(folder,id+'.'+stage),'utf8')
    ]))
    captured.set(programKey(source),true)
  }
}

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
    const {program}=new T.WebGLProgram(renderer,cacheKey,params,{})
    const key=programKey(program)
    const known=captured.has(key)
    report.push({id,quality,relief,key,known})
    if(!known&&!missing.has(key))missing.set(key,{id,program})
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
  // scene. Omitting the directional light changes the source prefix.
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
    vertexShader:distanceVertex,fragmentShader:distanceFragment,defines:{LAMP_STEPS:0},
    depthWrite:false,depthTest:false,transparent:true,side:T.FrontSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,toneMapped:false
  })
  compile('lamp-distant',distant,plain,positionOnly,true)
}

for(const [quality,relief] of [[1,true],[2,true],[0,false],[1,false],[2,false]]){
  await assemble(quality,relief)
}


function write(file,data){
  if(existsSync(file)&&readFileSync(file,'utf8')===data)return
  const tmp=file+'.'+process.pid+'.tmp'
  writeFileSync(tmp,data)
  renameSync(tmp,file)
}

if(output)mkdirSync(output,{recursive:true})
const rows=[]
for(const {id:name,program} of missing.values()){
  const id=String(rows.length).padStart(3,'0')
  rows.push([id,program.vert.length,program.frag.length,1,name])
  if(output)for(const stage of stages)write(join(output,id+'.'+stage),program[stage])
}
if(options.audit)write(resolve(options.audit),JSON.stringify(report,null,2))
if(output)write(manifest(output),JSON.stringify(rows))
if(options.verify){
  const {verify}=await import('./verify.mjs')
  const runtime=await load('src/webgpu/programs.js')
  await verify({root,report,programsSeen,runtime,library:options.library,compiled:options.compiled})
}
if(output){
  const generated=new Set(report.map(row=>row.key)).size
  console.log({
    recipes:report.length,distinct:generated,matched:generated-rows.length,
    supplemental:rows.length,total:captured.size+rows.length
  })
}
