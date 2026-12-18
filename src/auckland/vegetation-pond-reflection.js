// Inland ponds share the harbour's planar reflection target. Only the
// most visible inland surface uses it, and only when the sea pass would
// be idle. Shores and ponds share the same light and shadow coordinates.
import * as T from '../../vendor/three/three.module.js'
import {home,toVilla} from './archive.js'

const views=new WeakMap()
const off=-9999

export function inlandReflection(longLight,water){
  const material=new T.ShaderMaterial({wgslProgram:'vegetation/pond',uniforms:{...water,mirrorLevel:{value:off},mud:{value:null},grit:{value:null},bankTurf:{value:null}}})
  const mirrors=new Set()
  views.set(longLight,{mirrors,material})
  const active=material.uniforms.mirrorLevel
  return {
    material,
    select(camera,dir,enabled){
      let best=.00063,next=off
      if(enabled){
        const p=camera.position
        const tan=Math.tan(camera.fov*Math.PI/360)
        const spread=1/Math.sqrt(1+tan*tan*(1+camera.aspect*camera.aspect))
        for(const item of mirrors){
          const {x,y,z,r}=item
          if(p.y<=y+.18)continue
          const dx=x-p.x,dy=y-p.y,dz=z-p.z
          const d=Math.hypot(dx,dy,dz)
          if(d>r+117||dx*dir.x+dy*dir.y+dz*dir.z+r<spread*d)continue
          const score=r*r/(d*d+3)*(y===active.value?1.3:1)
          if(score>best){best=score;next=y}
        }
      }
      active.value=next
      return next===off?null:next
    }
  }
}

export function pondMesh(packet,mat,chunk){
  const {material,mirrors}=views.get(mat.flightSun)
  const {data,offset,level}=packet
  if(mat.weather&&!material.uniforms.solarFlux)Object.assign(material.uniforms,mat.weather)
  material.uniforms.mud.value=mat.earth.map
  material.uniforms.grit.value=mat.aggregate.map
  material.uniforms.bankTurf.value=mat.lawn.map
  const g=new T.BufferGeometry()
  const fields=new T.InterleavedBuffer(data.subarray(0,offset),7)
  g.setAttribute('position',new T.InterleavedBufferAttribute(fields,3,0))
  g.setAttribute('shoreInfo',new T.InterleavedBufferAttribute(fields,4,3))
  g.setIndex(new T.BufferAttribute(new Uint32Array(data.buffer,offset*4),1))
  g.computeBoundingSphere()
  const surface=new T.Mesh(g,material)
  surface.name='Auckland freshwater'
  surface.renderOrder=74
  const centre=g.boundingSphere.center
  const [x,z]=toVilla(centre.x+chunk.x,centre.z+chunk.z)
  const area={x,y:level-home.alt,z,r:g.boundingSphere.radius}
  mirrors.add(area)
  g.addEventListener('dispose',()=>mirrors.delete(area))
  return surface
}
