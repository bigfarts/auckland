import * as T from '../../vendor/three/three.module.js'
import {groundNormals} from './ground-finish.js'
import {cellOf,keyOf} from './archive.js'

// Tags are indexed in global ground-block coordinates. Departing cells
// never hide the distant surface while the replacement is still loading.

export function landCoverage(){
  const tex=new T.DataTexture(new Uint8Array(32*32),32,32,T.RedFormat)
  tex.needsUpdate=true
  return tex
}
export function markGround(horizon,groups){
  const tex=horizon.mat.inner.ground.uniforms.groundCoverage.value
  const cover=tex.image.data
  cover.fill(0)
  for(const {ground} of groups.values())if(ground){
    const {x,z,size}=ground
    for(let i=x/120;i<(x+size)/120;i++)for(let j=z/120;j<(z+size)/120;j++){
      const k=(i&31)+32*(j&31)
      if(size===120)cover[k]=255
      else if(!cover[k])cover[k]=127
    }
  }
  tex.needsUpdate=true
}

// The outer surface is two *planar triangles* per square. Bilinear
// filtering would bow their common diagonal and pull ridges apart.
export function coarseHeights(position,x,z,coarse){
  const y=new Float32Array(position.length/3)
  for(let k=0;k<y.length;k++){
    if(!coarse){y[k]=position[k*3+1]-.132;continue}
    const a=(x+position[k*3])/12,c=(z+position[k*3+2])/12
    const i=Math.min(99,a|0),j=Math.min(99,c|0)
    const u=a-i,v=c-j,t=3*(i+j*101)+1
    y[k]=u+v<=1?coarse[t]*(1-u-v)+coarse[t+3]*u+coarse[t+303]*v:
      coarse[t+306]*(u+v-1)+coarse[t+3]*(1-v)+coarse[t+303]*(1-u)
  }
  return y
}

export function ridgeMesh(data,horizon,mat){
  const {x,z,ridge}=data
  const {position,albedo,normal,substrate,index}=ridge
  const [i,j]=cellOf(x,z)
  const old=horizon.near.get(keyOf(i,j))?.terrain.geometry.attributes.position.array
  const low=coarseHeights(position,x-1200*i,z-1200*j,old)
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index,1))
  g.setAttribute('position',new T.BufferAttribute(position,3))
  g.setAttribute('lower',new T.BufferAttribute(low,1))
  g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
  g.setAttribute('pigment',new T.BufferAttribute(albedo,3,true))
  g.setAttribute('substrate',new T.BufferAttribute(substrate,3,true))
  g.computeBoundingSphere()
  const material=new T.ShaderMaterial({wgslProgram:'terrain/ridge',uniforms:{
    ...horizon.mat.inner.ground.uniforms,...horizon.ortho.at(x,z),
    origin:{value:new T.Vector2(x,z)},normalLayers:{value:groundNormals(mat)}
  }})
  material.userData.dynamic=true
  const mesh=new T.Mesh(g,material)
  mesh.name='Auckland surveyed landform'
  // Low ridges cast real shadows over the water and down the lee
  // slope. The caster uses NZTM positions under the solar scene root.
  if(horizon.view.drawLandscapeShadows){
    const sun=horizon.outlook.sun,shade=sun.caster(mesh)
    shade.position.set(x,-.44,z)
    mesh.userData.landShade={shade,sun}
  }
  return mesh
}
