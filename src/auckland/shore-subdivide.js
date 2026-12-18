import {refinement,ledgePost} from './shore-ledges.js'

// Only raised ground cells containing measured posts need replacing.
// Run the dense interpolation in the same worker as the one-metre grid,
// retaining coarse triangles everywhere else and at distant LODs.
export function shoreCuts(b,n,step,grid,retention){
  if(step!==1)return
  const {cx,cz,ox,oz,size}=b
  const sites=b.region.at(cx,cz)?.ledges
  if(!sites)return
  const active=new Set()
  const r=refinement
  for(const {x,z,w,d,n:cols,field} of sites){
    if(x>=ox+size||z>=oz+size||x+w<=ox||z+d<=oz)continue
    for(let j=Math.max(0,oz-z);j<d&&z+j<oz+size;j++){
      outer:for(let i=Math.max(0,ox-x);i<w&&x+i<ox+size;i++){
        const base=(i+j*cols)*r
        for(let t=0;t<=r;t++)for(let s=0;s<=r;s++){
          if(field[base+s+t*cols]){
            active.add(x+i-ox+(z+j-oz)*(n-1))
            continue outer
          }
        }
      }
    }
  }
  if(!active.size)return
  // The same tile can also contain a cut retaining wall. Preserve the
  // subdivided wall faces, and account for the extra triangle indices.
  const cuts=retention?.cuts||[]
  for(const [id] of cuts)active.delete(id>>1)
  if(!active.size)return
  const nodes=[],indices=[],offsets=[],lookup=new Map()
  const pitch=size*r+1
  function node(i,j){
    const id=i+j*pitch
    let idx=lookup.get(id)
    if(idx!==undefined)return idx
    idx=nodes.length/6
    lookup.set(id,idx)
    const u=i/r,v=j/r,x=u+ox,z=v+oz
    const border=Math.min(u,v,size-u,size-v)<1
    const h=border?grid(x,z):b.ground(x,z)
    nodes.push(u,h+.132,v,0,0,ledgePost(sites,x,z)&63)
    return idx
  }
  let k=0
  for(const cell of [...active].sort((a,c)=>a-c)){
    while(k<cuts.length&&cuts[k][0]<cell*2)k++
    offsets.push(6*(cell+k))
    const x=cell%(n-1)*r,z=Math.floor(cell/(n-1))*r
    for(let j=z;j<z+r;j++)for(let i=x;i<x+r;i++){
      const a=node(i,j),c=node(i+1,j),d=node(i,j+1),e=node(i+1,j+1)
      indices.push(a,d,c,d,e,c)
    }
  }
  for(const [id,index] of lookup){
    const i=index*6
    const slope=axis=>{
      const a=lookup.get(id-axis),c=lookup.get(id+axis)
      if(a===undefined&&c===undefined)return 0
      const dy=nodes[(a??index)*6+1]-nodes[(c??index)*6+1]
      return r*dy*(a!==undefined&&c!==undefined?.5:1)
    }
    nodes[i+3]=slope(1)
    nodes[i+4]=slope(pitch)
  }
  return {nodes:new Float32Array(nodes),indices:new Uint32Array(indices),offsets:new Uint32Array(offsets)}
}

export function splitShore(src,{n,pad,ledges},chunk){
  const {nodes,indices,offsets}=ledges
  const first=src.raised.length,count=nodes.length/6,span=chunk.size+2*pad
  const Index=count+first>65535?Uint32Array:Uint16Array
  const index=new Index(src.index.length-6*offsets.length+indices.length)
  const out={index,rockTone:new Uint8Array(count)}
  let to=0,from=0
  for(const offset of offsets){
    const cut=src.index.length/2+offset
    index.set(src.index.subarray(from,cut),to)
    to+=cut-from
    from=cut+6
  }
  index.set(src.index.subarray(from),to)
  to+=src.index.length-from
  for(let i=0;i<indices.length;i++)index[to+i]=first+indices[i]
  for(const id of ['positions','raised','normals','colour','metric','uv']){
    const old=src[id],dim=old.length/first
    out[id]=new old.constructor(old.length+count*dim)
    out[id].set(old)
  }
  for(let i=0,k=0;i<count;i++,k+=6){
    const node=first+i,u=nodes[k],v=nodes[k+2],dx=nodes[k+3],dz=nodes[k+4]
    const offset=node*3,unit=32767/Math.sqrt(dx*dx+dz*dz+1)
    const sample=(Math.round(u)+Math.round(v)*n)*3
    out.raised[node]=1
    out.positions[offset]=u
    out.positions[offset+1]=nodes[k+1]
    out.positions[offset+2]=v
    out.normals[offset]=Math.round(dx*unit)
    out.normals[offset+1]=Math.round(unit)
    out.normals[offset+2]=Math.round(dz*unit)
    out.metric[node*2]=u+chunk.x
    out.metric[node*2+1]=v+chunk.z
    out.uv[node*2]=(u+pad)/span
    out.uv[node*2+1]=(v+pad)/span
    for(let j=0;j<3;j++)out.colour[offset+j]=src.colour[sample+j]
    out.rockTone[i]=nodes[k+5]
  }
  return out
}
