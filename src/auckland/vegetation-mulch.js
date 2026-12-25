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

// As in lawnRim, leave room for blade deflection. Here there is no
// mask texel at the edge, so reserve the last centimetre explicitly.
const clearance=.01,radius=.31
export function bedRim(items,x,z,y,heads=false){
  let rim=1
  for(const t of items){
    const a=x-t.x,b=z-t.z
    if(t.edges){
      const height=t.y+t.sx*a+t.sz*b-y
      if(height>(heads?.37:.217)||height<-.073)continue
      const gap=slabGap(t.edges,a,b)-clearance
      if(heads&&gap<.409)return 0
      if(gap<=0)return 0
      if(gap<rim*radius)rim=gap/radius
    }else if(t.half!=null){
      const gap=Math.max(Math.abs(a*t.tx+b*t.tz)-t.run,Math.abs(a*t.tz-b*t.tx)-t.half)-clearance
      if(gap<=0)return 0
      if(gap<rim*radius)rim=gap/radius
    }else{
      const q=a*a+b*b
      if(q<t.inner||q<t.outer&&within(t.ring,x,z))return 0
    }
  }
  return rim
}
export const inBed=(items,x,z)=>bedRim(items,x,z)===0

function add(field,occupied,id,t){
  let cell=field.cells.get(id)
  if(!cell)field.cells.set(id,cell=[])
  cell.push(t)
  occupied.push(id,t)
}

// Age and wind can flatten the tips over an edge. Measure the gap to
// each supporting half-plane, including bevels at a shop threshold.
function slabGap(edges,x,z){
  let d=-Infinity
  for(let i=0;i<edges.length;i+=3)d=Math.max(d,x*edges[i]+z*edges[i+1]-edges[i+2])
  return d
}
function bindSlabs(chunk,field,occupied){
  const p=chunk.slabs,pad=.409+clearance
  for(let n=0;n<p.length;n+=11){
    const x=p[n],z=p[n+1],edges=[]
    let l=0,r=0,a=0,b=0
    for(let k=n,j=n+6;k<n+8;j=k,k+=2){
      const u=p[k]-x,v=p[k+1]-z
      l=Math.min(l,u);r=Math.max(r,u);a=Math.min(a,v);b=Math.max(b,v)
      const dx=p[k]-p[j],dz=p[k+1]-p[j+1],d=Math.hypot(dx,dz)
      if(d>.001)edges.push(-dz/d,dx/d,(v*dx-u*dz)/d)
    }
    if(edges.length<9)continue
    const t={x:chunk.x+x,z:chunk.z+z,edges,y:p[n+8],sx:p[n+9],sz:p[n+10]}
    for(let i=Math.floor(l+x-pad);i<=Math.floor(r+x+pad);i++)
      for(let j=Math.floor(a+z-pad);j<=Math.floor(b+z+pad);j++)
        if(slabGap(edges,i+.5-x,j+.5-z)<=.708+pad)add(field,occupied,key(chunk.x+i,chunk.z+j),t)
  }
}

// The same rectangular profiles that carry footsteps over stairs,
// garage aprons and entrance landings also displace grass. A flight
// may span several lawn tiles. Index it once with its owner chunk.
export function bindSteps(mesh,chunk,mat){
  if(!mat.plantQuality||chunk.level!==0||!chunk.gardenSteps?.length&&!chunk.slabs)return
  const field=mulchCover(mat),occupied=[]
  if(chunk.slabs)bindSlabs(chunk,field,occupied)
  for(const p of chunk.gardenSteps||[]){
    const {tx,tz,half}=p,run=p.steps.at(-2)*.5
    if(!(run>0&&half>0))continue
    const x=p.x+tx*run,z=p.z+tz*run
    const a=Math.abs(tx),b=Math.abs(tz)
    const pad=radius+clearance
    const w=(run+pad)*a+(half+pad)*b,d=(run+pad)*b+(half+pad)*a
    const margin=(a+b)*.5+pad,t={x,z,tx,tz,half,run}
    for(let u=Math.floor(x-w);u<=Math.floor(x+w);u++)for(let v=Math.floor(z-d);v<=Math.floor(z+d);v++){
      const i=u+.5-x,j=v+.5-z
      if(Math.abs(i*tx+j*tz)<=run+margin&&Math.abs(i*tz-j*tx)<=half+margin)add(field,occupied,key(u,v),t)
    }
  }
  track(mesh.geometry,field,occupied)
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
      add(field,occupied,key(u,v),t)
    }
  }
  track(geo,field,occupied)
}
function track(geo,field,occupied){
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
