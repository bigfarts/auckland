import * as T from '../../vendor/three/three.module.js'
import {sampleOffsets,contactStride as fields} from './vegetation-habits.js'

function contactMaterial(mat){
  return new T.ShaderMaterial({
    wgslProgram:'vegetation/contact',
    uniforms:{focusPatch:mat.roadFootprint?.focusPatch||{value:new T.Vector3()}},
    transparent:true,depthWrite:false,
    blending:T.CustomBlending,
    blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
  })
}

export function contactMesh({data},mat){
  const geo=new T.InstancedBufferGeometry()
  const p=[],index=[]
  for(let i=0;i<8;i++){
    const [x,z]=sampleOffsets[i]
    p.push(x,i,z)
    if(i<4)index.push(8,4+i,i,8,(i+1)%4,4+i)
  }
  p.push(0,8,0)
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setIndex(index)
  const buffer=new T.InstancedInterleavedBuffer(data,fields)
  for(const [i,name] of ['root','slope','corners','penumbra'].entries())
    geo.setAttribute(name,new T.InterleavedBufferAttribute(buffer,4,i*4))
  geo.instanceCount=data.length/fields
  const box=new T.Box3(),point=new T.Vector3()
  for(let i=0;i<data.length;i+=fields)box.expandByPoint(point.fromArray(data,i))
  geo.boundingSphere=box.getBoundingSphere(new T.Sphere())
  geo.boundingSphere.radius+=3.94
  const mesh=new T.Mesh(geo,mat.plantContact??=contactMaterial(mat))
  mesh.name='Auckland vegetation contact'
  mesh.renderOrder=-4
  return mesh
}
