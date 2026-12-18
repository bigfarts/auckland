import * as T from '../../vendor/three/three.module.js'
import {wovenPanel,blueGlass} from './station-screen-material.js'
import {castSurface} from './station-cast.js'
import {paintStencils} from './station-signs.js'

// Indoor geometry is shielded from sun and the moving outdoor probe.
// A continuous low-intensity fill supports the pools of direct light
// below each luminaire. Specular glints follow the eye in the same
// reference frame as the outdoor reflections.
// Underground lighting is already compensated for sceneGrade.
// Meter its final brightness. Refine the polished-floor tag only past
// the platform edge, preserving the existing reflection boundary.

function platformMaterial(mat,indoor,pavers=false){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.878,
    map:mat.road.map,normalMap:mat.road.normalMap,normalScale:new T.Vector2(.327,.327)})
  if(indoor)m.normalScale.set(.044,.044)
  if(indoor==='britomart')m.defines={BRITOMART:1}
  if(indoor==='manukau')m.defines={MANUKAU:1}
  if(pavers)m.defines={STATION_PAVERS:1}
  m.customProgramCacheKey=()=>indoor==='manukau'?'MIT stone':pavers?'Manukau pavers':indoor==='britomart'?'Britomart stone':indoor?'Inside platform':'Platform asphalt'
  return m
}

function inside(aggregate){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.688,side:T.DoubleSide,
    ...(aggregate?{map:aggregate.map,normalMap:aggregate.normalMap,
      normalScale:new T.Vector2(.251,.251),color:new T.Color(1.462,1.587,1.751)}:{})})
  m.customProgramCacheKey=()=>aggregate?'Lined station':'Station hall'
  return m
}

// Perforated timber ceiling at the MIT atrium. Alternate the fine
// veneer direction across a repeated diamond, filtering the holes to
// an average tone when the viewer reaches the street.
function campusLining(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.749,side:T.DoubleSide})
  m.customProgramCacheKey=()=> 'MIT perforated panels'
  return m
}
function windScreen(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.118,metalness:.193,
    transparent:true,depthWrite:false,side:T.DoubleSide,envMapIntensity:.961})
  m.forceSinglePass=true
  m.customProgramCacheKey=()=> 'Station windscreens'
  return m
}

// Lamella finishes on station roofs. UV coordinates are physical metres
// along a panel and across adjacent boards. The same spacing continues
// around the curved roof and over separately streamed structural bays.
function lining(){
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
    roughness:.618,metalness:.023,envMapIntensity:.632})
  m.customProgramCacheKey=()=> 'Station timber slats'
  return m
}
function cascade(mat){
  const stone=new T.MeshStandardMaterial({vertexColors:true,map:mat.aggregate.map,
    normalMap:mat.aggregate.normalMap,normalScale:new T.Vector2(.176,.087),
    roughness:.235,metalness:.331,envMapIntensity:1.23})
  stone.customProgramCacheKey=()=> 'Maungawhau basalt water curtain'
  stone.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather)
  }
  return stone
}

// Back-lit PTFE. UV counts complete panels so each welded seam crosses
// a physical arch. The reverse face admits light from above the canopy.
function sail(mat){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.customProgramCacheKey=()=> 'Tensioned station membrane'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather)
  }
  return m
}

// A single continuous field of lozenge pavers crosses the angular
// Panmure concourse. Both halves of a joint use the same local UVs.
function basalt(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.538,
    map:mat.aggregate.map,normalMap:mat.aggregate.normalMap,normalScale:new T.Vector2(.108,.108)})
  m.customProgramCacheKey=()=> 'Panmure basalt flags'
  return m
}

// Two-colour chevrons in the raised approach tables. Model the
// brick bond in metres so every streamed block meets on a joint.
function entryPaving(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.671,
    map:mat.aggregate.map,normalMap:mat.aggregate.normalMap,normalScale:new T.Vector2(.108,.108)})
  m.customProgramCacheKey=()=> 'Station approach bricks'
  return m
}

function perforated(){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,depthWrite:false})
  m.customProgramCacheKey=()=> 'Pedestrian bridge perforated guard'
  return m
}

// A woven field of circular perforations on the warm metal bridge
// screens. This map is shared by colour and depth passes, so the sun
// also leaves broken bands on the floor. Generate it only on demand.
function perforatedCopper(){
  const canvas=document.createElement('canvas')
  const w=768,h=384
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  c.fillStyle='#fff';c.fillRect(0,0,w,h)
  c.globalCompositeOperation='destination-out'
  for(let j=0;j<64;j++){
    c.beginPath()
    for(let i=0;i<128;i++){
      const x=i*6+1.5+3*(j%2),z=j*6+3,t=x/w*Math.PI*2,v=z/h
      const bend=.97*Math.sin(t+v*1.86)+.62*Math.sin(2*t-5*v)
      const rib=Math.cos(6*t+5.22*bend+v*22.63)
      const radius=rib>.822?1.083:2.51+.289*Math.sin(3*t+3*v)
      c.moveTo(x+radius,z)
      c.arc(x,z,radius,0,Math.PI*2)
    }
    c.fill()
  }
  const map=new T.CanvasTexture(canvas)
  map.wrapS=T.RepeatWrapping
  map.anisotropy=6
  const m=new T.MeshPhongMaterial({map,vertexColors:true,side:T.DoubleSide,transparent:true,
    depthWrite:false,alphaTest:.174,specular:0x574336,shininess:29})
  m.forceSinglePass=true
  return m
}

export function stationMaterials(mat){
  mat.stationCast=castSurface(mat)
  mat.stationWireMesh=wovenPanel()
  mat.stationFrit=blueGlass()
  mat.stationBasalt=basalt(mat)
  mat.stationBrick=entryPaving(mat)
  mat.stationMesh=perforated()
  mat.stationSail=sail(mat)
  mat.stationCascade=cascade(mat)
  mat.stationTimber=lining()
  mat.stationDeck=platformMaterial(mat,false)
  mat.stationPavers=platformMaterial(mat,false,true)
  mat.subwayDeck=platformMaterial(mat,true)
  mat.mitFloor=platformMaterial(mat,'manukau')
  mat.britomartDeck=platformMaterial(mat,'britomart')
  mat.stationInside=inside()
  mat.stationStone=inside(mat.aggregate)
  mat.stationLining=campusLining()
  mat.stationGlass=windScreen()
  const glow=mat.stationLight=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  glow.customProgramCacheKey=()=> 'Station luminaire'
  glow.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather)
  }
  if(typeof document==='undefined')return
  let copper
  Object.defineProperty(mat,'stationCopper',{enumerable:true,get:()=>copper??=perforatedCopper()})
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=512
  paintStencils(canvas.getContext('2d'))
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  mat.stationMark=new T.MeshStandardMaterial({map,alphaTest:.37,roughness:.814,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
}
