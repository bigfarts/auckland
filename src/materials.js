import {surfaceLoader} from './starting-view.js'
import {loadImage,fetchAsset} from './asset-load.js'
import * as T from '../vendor/three/three.module.js'
import {probeOrigin} from './reflections.js'
import {roadSurface} from './surface.js'
import {V,PI} from './mesh.js'
import {daylight} from './skylight.js'

// Estimated solar position 23:57:46 UTC, 27 October 2026 (photo GPS time).
// 65.8° elevation, bearing 4.2° clockwise from true north.
export const sunDir=V(.19126,.91201,-.36285).normalize()
const publicFile=path=>new URL((import.meta.env?.BASE_URL||'./public/')+path,document.baseURI).href
export const asset=name=>window.localAssets?.[name]||publicFile('assets/'+name)

export function pattern(w,h,paint){
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  paint(canvas.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=8
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  return tex
}
export const windTime={value:0}
export const windBands={value:new T.Vector4()},windEnvelope={value:new T.Vector4()}
export function advanceWind(dt){
  const t=windTime.value+=Math.min(.1,dt)
  // Primary motion, fine ripple and the two sidebands of the gust envelope.
  const fade=T.MathUtils.smoothstep(t,0,1.35)/512
  const wave=(out,a,b)=>out.set(Math.sin(a*t),Math.cos(a*t),Math.sin(b*t),Math.cos(b*t)).multiplyScalar(fade)
  wave(windBands.value,1.4,3.3)
  wave(windEnvelope.value,.49,2.31)
}
function foliage(map,plane){
  const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:plane ? .603 : .48})
  mat.shadowSide=T.DoubleSide
  mat.onBeforeCompile=s=>{
    s.uniforms.windTime=windTime
    if(plane)s.uniforms.bladeRange={value:new T.Vector2(19,26.7)}
  }
  mat.customProgramCacheKey=()=>plane?'plane':'bush'
  return mat
}
export const {prepareMaterials,materials}=surfaceLoader(readMaterials)

async function readMaterials(quality,progress,relief){
  const loader=new T.TextureLoader(),mat={}
  let n=0
  // The embedded viewer retains the original PNGs. Use the same logical
  // name for the size limit on both routes, including the plane atlas.
  function atlas(id){
    const png=id+'.png'
    if(window.localAssets)return image(png)
    // A stale or partial publication can still have the original texture.
    return image(png,false,publicFile('atlas/'+id+'.webp')).catch(()=>image(png))
  }
  async function image(file,normal=false,url=asset(file)){
    let t
    if(quality&&typeof createImageBitmap==='function'){
      try{
        const response=await fetchAsset(url)
        if(response.ok){
          const source=await createImageBitmap(await response.blob(),{
            imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none'
          })
          t=new T.Texture(source)
          t.flipY=false
          t.needsUpdate=true
        }
      }catch{/* The image loader can use its native decoder. */}
    }
    t??=await loadImage(loader,url)
    if(!quality&&typeof createImageBitmap==='function'){
      const {width,height}=t.image
      const limit=/^(bark|road|plane)/.test(file)?1536:file.startsWith('detail/')?768:1024
      const size=limit/Math.max(width,height)
      if(size<1){
        try{
          t.image=await createImageBitmap(t.image,{
            resizeWidth:Math.round(size*width),resizeHeight:Math.round(size*height),
            imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none',resizeQuality:'high'
          })
          t.flipY=false
        }catch{/* Use the original map on browsers without resize support. */}
      }
    }
    if(!normal)t.colorSpace=T.SRGBColorSpace
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=quality===0?4:8
    progress(++n)
    return t
  }
  const base=(options={})=>new T.MeshLambertMaterial({vertexColors:true,...options})
  const pbr=(options={})=>new T.MeshStandardMaterial({vertexColors:true,...options})
  mat.paint=base()
  mat.detail=base()
  mat.detail.userData.limit=54
  mat.metal=pbr({roughness:.36,metalness:.48})
  mat.iron=base()
  mat.iron.userData.casts=false
  mat.glass=pbr({color:0x485b68,metalness:.38,roughness:.085,envMapIntensity:1.05})
  reflections(mat.glass)
  mat.stripe=base({polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
  mat.stripe.userData.casts=false
  mat.far=base({side:T.DoubleSide})
  mat.far.userData.casts=false
  const scans=[
    ['road',4.65,[.297,.304,.277],.526],['path',2.8,[1.66,2.28,3.08],.35],
    ['aggregate',2.45,[1,1.22,1.5],.42],['earth',1.7,[.85,.85,.9],.6],
    ['lawn',2.1,[.453,.934,.539],.72],['bark',2.4,[1.93,2.22,2.29],.72]
  ]
  const [hdr]=await Promise.all([
    daylight(asset('daylight.bin'),!quality),
    ...[['siding','white_planks_clean'],['roof','corrugated_iron_03']].map(async([key,name])=>{
      const [map,normalMap]=await Promise.all([image('detail/'+name+'_diff.jpg'),image('detail/'+name+'_nor_gl.jpg',true)])
      if(key==='roof'){
        map.repeat.set(.615/4.65,.615/2.7)
        normalMap.repeat.copy(map.repeat)
        mat.roof=pbr({map,normalMap,roughness:.57,metalness:.23,side:T.DoubleSide,color:new T.Color(6.06,5.43,5.42)})
        mat.roof.normalScale.set(.81,.81)
        mat.roof.userData.tile=.615
      }else{
        mat.siding=pbr({map,normalMap,roughness:.67,metalness:.015,color:new T.Color(2.118,2.54,2.88)})
        mat.siding.normalScale.set(.66,.66)
      }
    }),
    ...['cliff_side','seaside_rock','sand_02','coast_sand_01','coast_depth'].map(async name=>{
      mat[name]=await image('detail/'+name+'.jpg',true)
    }),
    image('detail/short_grass.jpg',true).then(t=>{mat.shortGrass=t.image}),
    ...(quality?['01','03'].map(async key=>{
      mat['forest'+key]=(await image('detail/forest_ground_'+key+'.webp',true)).image
    }):[]),
    ...[['stoneGrain','worn_asphalt_diff'],['fractures','cracked_concrete_02_diff'],['moss','moss']].map(async([key,name])=>{
      mat[key]=await image('detail/'+name+'.jpg')
    }),
    ...scans.map(async ([id,tile,tint,k])=>{
      const [map,normalMap]=await Promise.all([image(id+'_diff.jpg'),image(id+'_nor_gl.jpg',true)])
      const m=mat[id]=(id==='road'?pbr:base)({map,normalMap,color:new T.Color(...tint),normalScale:new T.Vector2(k,k)})
      if(id==='road')m.roughness=.925
      m.userData.tile=tile
      if(id!=='bark')m.userData.casts=false
    }),
    ...[['brick','brick_wall_001',3],['plaster','painted_plaster_wall',2],['rock','stone_tile_wall',2]].map(async ([id,name,tile])=>{
      mat[id]=base({map:await image(name+'.jpg'),color:new T.Color().setScalar(id==='brick'?1.3:1.92)})
      mat[id].userData.tile=tile
    }),
    ...((quality&&relief)?['bark','road']:[]).map(async id=>{
      const map=await image('detail/'+id+'_surface.jpg',true)
      map.userData.steps=quality===1?9:15
      mat[id+'Relief']=map
    }),
    ...(quality?[atlas('lamina').then(t=>{
      t.anisotropy=4
      t.wrapS=t.wrapT=T.ClampToEdgeWrapping
      mat.lamina=t
    })]:[]),
    ...['plane','garden'].map(async id=>{
      const t=await atlas(id)
      t.anisotropy=2
      t.wrapS=t.wrapT=T.ClampToEdgeWrapping
      mat[id]=foliage(t,id==='plane')
    })
  ])
  // The preview uses the photograph branch of the same sky program.
  // Leave the other sampler slots bound even after the weather maps close.
  const empty={value:null}
  const sky=new T.Mesh(new T.SphereGeometry(3300,48,24),new T.ShaderMaterial({
    wgslProgram:'sky/weather',side:T.BackSide,depthWrite:false,
    uniforms:{sky:{value:hdr},sun:{value:sunDir},offset:{value:2437/4096-.5-Math.atan2(sunDir.z,sunDir.x)/(2*PI)},
      weatherMode:{value:0},weatherSky:empty,skyFocus:empty,pathLight:empty,lunar:empty}
  }))
  sky.frustumCulled=false
  sky.renderOrder=100
  return {sky,mat}
}

// Canvas type stays sharp on street plates at close range, including macrons.
export function label(b,str,w,h,bg,fg,size=.68,font='Arial',border=false){
  const key='text-'+[str,w,h,bg,fg,size,font,border].join('/')
  if(!b.mat[key]){
    const map=pattern(Math.ceil(w/h*128),128,(ctx,W,H)=>{
      ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)
      ctx.fillStyle=fg;ctx.strokeStyle=fg;ctx.lineWidth=3.5
      if(border)ctx.strokeRect(5,5,W-10,H-10)
      ctx.font='bold '+(H*size)+'px '+font
      ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.fillText(str,W/2,H*.53,W*.91)
    })
    b.mat[key]=new T.MeshLambertMaterial({map,vertexColors:true})
    b.mat[key].userData.casts=false
  }
  return (x,y,z)=>b.face(key,0xffffff,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],[0,0,1,0,1,1,0,1])
}

// Keep the high frequency branch silhouettes in polished surfaces. The
// filtered PMREM alone is too soft on a windscreen. During cube capture the
// sampler points at an empty texture, never at the active framebuffer.
export const reflectedStreet={value:new T.CubeTexture()}
export function reflections(mat,car=false){
  mat.customProgramCacheKey=()=>car||'windows'
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{reflectedStreet,probeOrigin})
  }
}

// The scanned surfaces tile over metres. Add larger variations at street
// scale so that successive panels and bays never repeat the same wear.
function variation(mat,name,detail={},surface){
  mat.customProgramCacheKey=()=>name
  mat.onBeforeCompile=s=>{
    for(const [key,tex] of Object.entries(detail)){
      s.uniforms[key]={value:tex}
    }
    if(surface)roadSurface(s,surface)
  }
}
export function weathering(mat){
  variation(mat.bark,'bark')
  variation(mat.stripe,'paintWear',{grit:mat.stoneGrain})
  variation(mat.siding,'clapboards')
  variation(mat.roof,'corrugatedIron')
  variation(mat.paint,'timber')
  for(const id of ['road','path','lawn','aggregate']){
    variation(mat[id],id,id==='road'?{stoneGrain:mat.stoneGrain,fractures:mat.fractures}:id==='lawn'?{}:{fractures:mat.fractures,moss:mat.moss},id==='road'?mat.roadRelief:null)
  }
}
