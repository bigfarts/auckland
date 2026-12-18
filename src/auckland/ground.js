import * as T from '../../vendor/three/three.module.js'
import {splitShore} from './shore-subdivide.js'
import {strandVertices} from './strand.js'
import {regionalSun} from './daylight.js'
import {groundFinish} from './ground-finish.js'
import {lawnMesh} from './vegetation-lawn.js'
import {nearAlbert} from './streetscape-albert-levels.js'
import {splitAlbert} from './streetscape-albert-cut.js'
import {splitGround} from './streetscape-cut.js'
import {edgeOffsets} from './terrain-ridge-boundary.js'

// Keep the closest kerbs, path edges, road arrows and lettering at
// centimetre scale. Only one small rolling sheet needs this resolution.
export function detailSurface(mat){
  const centre=new T.Vector3(0,0,0)
  const plate={value:null}
  mat.roadFootprint={focusPatch:{value:centre},finePaint:plate}
  return data=>{
    const {mask,width,pad,x,z,size}=data
    const tex=new T.DataTexture(mask,width,width)
    tex.generateMipmaps=true
    tex.minFilter=T.LinearMipmapLinearFilter
    tex.magFilter=T.LinearFilter
    tex.anisotropy=8
    tex.needsUpdate=true
    plate.value?.dispose()
    plate.value=tex
    centre.set(x+size*.5,z+size*.5,1/(size+pad*2))
    mat.roadFootprint.bytes=mask.length
  }
}
function surface(ground,mask,mat,horizon,morph){
  const page=mat.ortho.at(ground.x+.5,ground.z+.5)
  const material=new T.MeshStandardMaterial({map:mask,roughness:.923})
  if(mat.surveyReach)material.defines={...material.defines,NEAR_COAST:1}
  if(horizon?.ridge)material.defines={...material.defines,RIDGE_EDGE:1}
  if(morph)material.defines.RIDGE_MORPH=1
  material.customProgramCacheKey=()=> 'Auckland roads'
  material.onBeforeCompile=s=>{
    s.uniforms.finePaint=mat.roadFootprint.finePaint
    if(horizon?.ridge){
      const {groundCoverage,ridgeRadius,pivot}=horizon.mat.inner.ground.uniforms
      Object.assign(s.uniforms,{groundCoverage,ridgeRadius,reliefPivot:pivot})
    }
    s.uniforms.focusPatch=mat.roadFootprint.focusPatch
    Object.assign(s.uniforms,page,mat.flightSun)
    const input={roadbed:mat.road.map,turf:mat.lawn.map}
    for(const [key,tex] of Object.entries(input))s.uniforms[key]={value:tex}
    groundFinish(s,mat)
  }
  material.userData.dynamic=true
  return regionalSun(material,mat.overview)
}

export function landMesh(packet,chunk,mat,horizon){
  const {width,mask,pad,n,heights,slopes,tint,step}=packet
  const v=n*n,s=chunk.size
  const positions=new Float32Array(v*6),uv=new Float32Array(v*4)
  const metric=new Float32Array(v*4),normals=new Int16Array(v*6)
  const raised=new Uint8Array(v*2),colour=new Uint8Array(v*6)
  const index=new Uint16Array((n-1)*(n-1)*12)
  const span=s+2*pad
  let k=0
  for(let band=0;band<2;band++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i*step,z=j*step,p=j*n+i,a=p+band*v
    positions[a*3]=x
    positions[a*3+1]=heights[p]+band*.132
    positions[a*3+2]=z
    raised[a]=band
    uv[a*2]=(x+pad)/span;uv[a*2+1]=(z+pad)/span
    metric[a*2]=x+chunk.x
    metric[a*2+1]=z+chunk.z
    const dx=slopes[p*2],dz=slopes[p*2+1],unit=32767/Math.sqrt(dx*dx+dz*dz+1048576)
    normals[a*3]=Math.round(dx*unit)
    normals[a*3+1]=Math.round(1024*unit)
    normals[a*3+2]=Math.round(dz*unit)
    const w=tint[p]
    colour[a*3]=((w>>11)/31)**2.16*255
    colour[a*3+1]=((w>>5&63)/63)**2.16*255
    colour[a*3+2]=((w&31)/31)**2.16*255
    if(i<n-1&&j<n-1){
      index[k++]=a;index[k++]=a+n;index[k++]=a+1
      index[k++]=a+n;index[k++]=a+n+1;index[k++]=a+1
    }
  }
  let arrays={positions,uv,metric,raised,colour,normals,index}
  if(packet.retention)arrays=splitGround(arrays,packet.retention)
  if(packet.ledges)arrays=splitShore(arrays,packet,chunk)
  const data=nearAlbert(chunk.x+s*.5,chunk.z+s*.5,s*.5)?splitAlbert(arrays,step):arrays
  const geo=new T.BufferGeometry()
  const offset=edgeOffsets(horizon,chunk,data)
  if(offset)geo.setAttribute('coarseOffset',new T.BufferAttribute(offset,1))
  geo.setIndex(new T.BufferAttribute(data.index,1))
  geo.setAttribute('position',new T.BufferAttribute(data.positions,3))
  geo.setAttribute('substrate',new T.BufferAttribute(strandVertices(packet.strand,s,data.positions,data.rockTone),3,true))
  geo.setAttribute('uv',new T.BufferAttribute(data.uv,2))
  geo.setAttribute('metric',new T.BufferAttribute(data.metric,2))
  geo.setAttribute('raised',new T.BufferAttribute(data.raised,1))
  geo.setAttribute('groundColour',new T.BufferAttribute(data.colour,3,true))
  geo.setAttribute('normal',new T.BufferAttribute(data.normals,3,true))
  const map=new T.DataTexture(mask,width,width)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  // A view along a street has a much shorter footprint across the
  // carriageway than along it. Preserve the narrow long edges.
  map.anisotropy=mat.plantQuality===2?16:chunk.level===0||mat.plantQuality?8:4
  map.needsUpdate=true
  const mesh=new T.Mesh(geo,surface(chunk,map,mat,horizon,offset))
  mesh.receiveShadow=true
  mesh.name='Auckland parcel ground'
  if(chunk.level===0&&mat.plantQuality)lawnMesh(mesh,packet,chunk,mat)
  return mesh
}
