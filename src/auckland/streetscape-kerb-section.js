import source from './streetscape-bluestone.js'
import {wayIds} from './streetscape-way-ids.js'

const bluestone=wayIds(source)
export const hasStone=item=>bluestone.has(item.id)

// Select only the matching surveyed edge. The opposite street of an
// intersection, a new splitter island and a service road can all fall
// inside the same 40 m spatial bucket as a bluestone street.
export function stoneAt(world,x,z,tx,tz){
  for(const r of world.segments(x,z,0)){
    if(!bluestone.has(r.id)||r.flags&94||r.k>8||r.k<3)continue
    const dx=x-r.ax,dz=z-r.az
    const u=dx*r.tx+dz*r.tz
    const across=Math.abs(dx*r.tz-dz*r.tx)
    if(u<-.37||u>r.len+.37||Math.abs(across-r.half)>.32)continue
    if(Math.abs(tx*r.tx+tz*r.tz)>.924)return true
  }
  return false
}

// The material joints need real arc length, including the parts of the
// survey ring outside this streamed block. The shorter local distances
// used to find crossing ramps deliberately skip those stretches.
const chainages=new WeakMap()
export function kerbChain(path){
  let chain=chainages.get(path)
  if(chain)return chain
  const at=new Float64Array(path.length/2)
  for(let j=1;j<at.length;j++){
    const i=j*2
    at[j]=at[j-1]+Math.hypot(path[i]-path[i-2],path[i+1]-path[i-1])*.02
  }
  // Close the final joint around islands, even on a curved return.
  const length=Math.max(.01,at[at.length-1])
  chain={at,concrete:Math.ceil(length/2.94)/length,stone:Math.max(1,Math.round(length/.914))/length}
  chainages.set(path,chain)
  return chain
}

// The kerb batch also carries unmodified parking and bridge panels.
// Put developed profile coordinates above all regional map UVs. U counts
// consecutive pours or stone blocks. V is the material and the distance
// around the profile in metres. Decode in the vertex shader before mixing.
export const stripBase=65536,stripScale=1024
export function kerbUV(a,b,sign,kind,h0,h1){
  const u=kind===2?a.stone:a.concrete,v=kind===2?b.stone:b.concrete
  const tag=stripBase+kind*stripScale
  const lo=tag+h0*stripScale,hi=tag+h1*stripScale
  return sign>0?[u,lo,u,hi,v,hi,v,lo]:[u,lo,v,lo,v,hi,u,hi]
}

// Vehicle cutdowns have a negative tag. Store U in metres either side
// of the opening centre, V as lip-to-heel fraction inside the width
// code. Reserve headroom for interpolation at terrain clip vertices.
export function crossingUV(a,c,sign,half,near,far){
  const tag=-stripBase-Math.round(half*100)*stripScale
  const lo=tag-(.125+.75*near)*stripScale,hi=tag-(.125+.75*far)*stripScale
  return sign>0?[a,lo,a,hi,c,hi,c,lo]:[a,lo,c,lo,c,hi,a,hi]
}
