import * as T from '../../vendor/three/three.module.js'
import {measuredSurface} from '../surface.js'
import {packSward} from './vegetation-sward.js'
import {packDuff} from './vegetation-duff-scan.js'

// A texture array keeps all the measured normal fields in one sampler,
// even on WebGL implementations limited to 16 fragment texture units.
export function groundNormals(mat){
  if(mat.groundNormals)return mat.groundNormals
  const order=['road','lawn','path','earth','aggregate',mat.aggregate.map,mat.earth.map,mat.stoneGrain,mat.fractures,mat.path.map,mat.moss,
    mat.cliff_side,mat.seaside_rock,mat.sand_02,mat.coast_sand_01,mat.coast_depth]
  const n=[512,1024,1536][mat.plantQuality||0]
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  const pixels=new Uint8Array(n*n*4*order.length)
  for(let i=0;i<order.length;i++){
    const source=typeof order[i]==='string'?mat[order[i]].normalMap.image:order[i].image
    // The low memory path hands us pre-flipped ImageBitmaps.
    const flip=typeof ImageBitmap!=='undefined'&&source instanceof ImageBitmap
    g.setTransform(1,0,0,flip?1:-1,0,flip?0:n)
    g.drawImage(source,0,0,n,n)
    pixels.set(g.getImageData(0,0,n,n).data,i*n*n*4)
  }
  packDuff(pixels,g,n,mat)
  packSward(pixels,g,n,mat)
  const tex=new T.DataArrayTexture(pixels,n,n,order.length)
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=mat.plantQuality===2?12:mat.plantQuality?8:4
  tex.needsUpdate=true
  mat.groundNormals=tex
  return tex
}
export function groundFinish(shader,mat,street=true){
  shader.uniforms.normalLayers={value:groundNormals(mat)}
  if(street)shader.uniforms.turfCalendar=mat.weather?.canopyDay||{value:46}
  if(mat.roadRelief)measuredSurface(shader,mat.roadRelief)
}

// Detached strata and rockfall use the same projections, wet line and
// measured surface response as the attached face of the headland.
export function coastalStone(mat){
  const rock=new T.MeshStandardMaterial({vertexColors:true,roughness:.863,side:T.DoubleSide})
  rock.customProgramCacheKey=()=> 'Auckland outcrops'
  rock.onBeforeCompile=shader=>{
    groundFinish(shader,mat,false)
  }
  return rock
}
