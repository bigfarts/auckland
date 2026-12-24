// Mulch beds arrive in the 60 m detail stream independently of the
// larger lawn meshes. Index the actual bed ring in metre cells. A tree
// just outside a ground block can therefore clear the grass on both
// sides of its edge, and unload in either order.
import {within,nearSegment} from './world.js'

const fields=new WeakMap()
const key=(i,j)=>i*262144+j
export function mulchCover(mat){
  if(!fields.has(mat))fields.set(mat,{cells:new Map(),version:0})
  return fields.get(mat)
}

export const bedsAt=(field,i,j)=>field.cells.get(key(i,j))

export function inBed(items,x,z){
  for(const t of items){
    const q=(x-t.x)**2+(z-t.z)**2
    if(q<t.inner||q<t.outer&&within(t.ring,x,z))return true
  }
  return false
}

// In vegetation-soil.js the origin has UV (0,0) and each spoke has
// two vertices at .517 and 1. Pots, balconies and raised planters use
// the same material with different UVs and do not reach the ground.
export function bindBeds(mesh,chunk,mat){
  if(!mat.plantQuality||chunk.level!==0)return
  const geo=mesh.geometry,uv=geo.attributes.uv.array,p=geo.attributes.position.array
  const field=mulchCover(mat),occupied=[]
  for(let j=0;j<uv.length;j+=2){
    if(uv[j]||uv[j+1])continue
    const x=p[1.5*j]+chunk.x,z=p[1.5*j+2]+chunk.z
    // Row beds start on the long axis, with a reduced U to keep
    // the seam dark. Their edge fade is measured across the hedge.
    const row=Math.abs(uv[j+4]-.704)<.001&&uv[j+5]===0
    let inner=Infinity,outer=0
    const ring=[]
    for(let k=j+2;k+3<uv.length;k+=4){
      const u=uv[k+2],v=uv[k+3]
      if(Math.abs(uv[k]-.517*u)>.001||Math.abs(uv[k+1]-.517*v)>.001)break
      if(row?ring.length===20:Math.abs(u*u+v*v-1)>.001)break
      // A few short shoots penetrate the loose chips on the outside
      // of a circular well. Leave the long faces of a hedge continuous.
      const scale=row?.807/Math.max(.807,Math.abs(v)):.717
      const q=1.5*(k+2),dx=(p[q]+chunk.x-x)*scale,dz=(p[q+2]+chunk.z-z)*scale
      inner=Math.min(inner,dx*dx+dz*dz)
      outer=Math.max(outer,dx*dx+dz*dz)
      ring.push(x+dx,z+dz)
    }
    if(ring.length<6)continue
    j+=2*ring.length
    // On a narrow strip the closest edge can be considerably nearer
    // than the closest corner. Bound the fast circular test once here.
    if(row){
      for(let i=0,k=ring.length-2;i<ring.length;k=i,i+=2)
        inner=Math.min(inner,nearSegment(x,z,ring[k],ring[k+1],ring[i],ring[i+1]))
    }else inner*=.811
    const t={x,z,ring,inner,outer}
    const r=Math.sqrt(outer)
    for(let u=Math.floor(x-r);u<=Math.floor(x+r);u++)for(let v=Math.floor(z-r);v<=Math.floor(z+r);v++){
      const id=key(u,v)
      let cell=field.cells.get(id)
      if(!cell)field.cells.set(id,cell=[])
      cell.push(t)
      occupied.push(id,t)
    }
  }
  if(!occupied.length)return
  field.version++
  function release(){
    for(let i=0;i<occupied.length;i+=2){
      const id=occupied[i],cell=field.cells.get(id)
      cell.splice(cell.indexOf(occupied[i+1]),1)
      if(!cell.length)field.cells.delete(id)
    }
    field.version++
    geo.removeEventListener('dispose',release)
  }
  geo.addEventListener('dispose',release)
}
