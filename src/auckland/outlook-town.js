import * as T from '../../vendor/three/three.module.js'
import {cityFrame,fieldSize,cityShadowUpdate} from './architecture-canyon.js'
import {roofUniforms} from './architecture-roof-shader.js'
import {drawRanges} from './mesh-ranges.js'

// One byte per block. Keep the farther silhouette until the exact street
// mesh is in the scene, including on frames where the visitor outruns a job.
export function townMaterial(uniforms,page=null){
  return new T.ShaderMaterial({wgslProgram:'outlook/town',side:T.DoubleSide,uniforms:{
    downtown:{value:null},frame:{value:new T.Vector4(...cityFrame)},...uniforms,...roofUniforms(page)
  }})
}
export function envelopeMesh(section,material){
  const {city,i,j}=section
  if(city.heights){
    const data=new T.DataTexture(city.heights,fieldSize,fieldSize,T.RGFormat)
    data.generateMipmaps=true
    data.magFilter=T.LinearFilter
    data.minFilter=T.LinearMipmapLinearFilter
    const update=cityShadowUpdate(data,material.uniforms.sunlight.value)
    update()
    material.onBeforeRender=update
    material.uniforms.downtown.value=data
  }
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(city.index,1))
  g.setAttribute('position',new T.BufferAttribute(city.position,3))
  g.setAttribute('owner',new T.BufferAttribute(city.owner,2))
  g.setAttribute('coating',new T.BufferAttribute(city.colour,4))
  g.setAttribute('uv',new T.BufferAttribute(city.uv,2))
  if(city.bounds){
    const [x,y,z,r]=city.bounds
    g.boundingSphere=new T.Sphere(new T.Vector3(x,y,z),r)
  }else g.computeBoundingSphere()
  const mesh=new T.Mesh(g,material)
  if(city.position instanceof Int16Array){
    mesh.position.set(i*1200+600,0,j*1200+600)
    mesh.scale.setScalar(1/32)
  }
  if(city.ranges)drawRanges(mesh,city.ranges)
  mesh.name='Auckland elevations'
  return mesh
}
