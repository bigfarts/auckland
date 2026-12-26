// Small page-local records fitted to measured jumps in the LINZ surface.
// Decode only pages in use. In particular, do not unpack the entire
// survey in every worker at startup.
import {within,nearSegment} from './world-math.js'
import {passageStep} from './architecture-passage-stamp.js'
import {wingPages} from './architecture-wing-data.js'
import {splitPages} from './architecture-split-data.js'
import {pitchStamp} from './architecture-hips.js'
import {tiers} from './architecture-tier-data.js'
import {tierFacets} from './architecture-tier-facets.js'
import {measuredHeight} from './architecture-ridges.js'

// Keep the original roof survey and the historical skyline independently
// verifiable. The latter carries no pitch data after reconstruction.
const packed=new WeakMap()
export function bindTier(r,row){
  packed.set(r,row.packed)
}

export function splitProfile(data){
  const [id,key,base,stamp,original,packed,kind,n,shape,a,b,angle,upper,lower]=data
  const level=([wall,slope,peak,x,y,c])=>({
    wall:wall*.1,peak:peak*.1,survey:slope?[angle,slope,peak-wall,x,y,c]:null
  })
  return {id,key,base,stamp,original,packed,kind,n,shape,a,b,high:level(upper),low:level(lower)}
}

const cache=new Map()
export function tierRows(i,j){
  const page=(i+128)*256+j+128
  const source=tiers[page]
  const extra=splitPages[page],wings=wingPages[page]
  const facets=tierFacets[page]
  if(!source&&!extra&&!wings&&!facets)return
  if(cache.has(page))return cache.get(page)
  const raw=source?atob(source):''
  let k=0,code=0
  const byte=()=>raw.charCodeAt(k++)
  const short=()=>(byte()|byte()<<8)<<16>>16
  const rows=new Map()
  function surface(angle){
    const wall=byte(),slope=byte()<<24>>24
    const survey=slope?[angle,slope,byte()-wall,short(),short(),short()]:null
    return {wall:wall*.1,peak:(wall+(survey?.[2]||0))*.1,survey}
  }
  while(k<raw.length){
    // Some survey infills have negative identifiers outside Int32.
    let b,unit=1
    do{
      b=byte()
      code+=(b&127)*unit
      unit*=128
    }while(b&128)
    const id=code%2?-(code+1)*.5:code*.5
    const x=short(),z=short(),base=short(),stamp=short()
    const a=short(),b2=short(),angle=short()
    const high=surface(angle),low=surface(angle)
    rows.set(id,{id,key:x*32768+z,base,stamp,n:a>>13,shape:b2>>13,
      a:a&8191,b:b2&8191,high,low})
  }
  // Keep earlier levels when independent later checks found the same ID.
  for(const list of [extra,wings])if(list)for(const data of list){
    const q=splitProfile(data)
    if(!rows.has(q.id))rows.set(q.id,q)
  }
  if(facets)for(const q of facets)if(!rows.has(q.id))rows.set(q.id,q)
  if(cache.size>=16)cache.delete(cache.keys().next().value)
  cache.set(page,rows)
  return rows
}

// Fractional indices refer to the clockwise, untangled perimeter. A
// changed survey must never reapply a seam to an unrelated wall.
export function tierStamp(outline,s){
  let sum=outline.length
  for(const p of outline){
    sum=31*sum+Math.round((p[0]-s.x)*10)|0
    sum=31*sum+Math.round((p[1]-s.z)*10)|0
  }
  return sum<<16>>16
}
export function tierRecord(m,outline){
  const s=m.s
  if(!s)return
  const r=m.r
  const seam=r[0]<0&&passageStep(r)
  if(seam)return splitProfile([r[0],0,r[2],tierStamp(outline,s),null,null,r[6],r[7],r[8],...seam])
  // The survey verifier passes a page of proposed records while it
  // checks existing doorways. Runtime pages use the compiled layer.
  const q=(s.tierRecords??tierRows(s.x/1200,s.z/1200))?.get(m.r[0])
  if(!q||q.base!==m.r[2]||tierStamp(outline,s)!==q.stamp)return
  if(q.original!=null&&packed.get(m.r)!==q.packed){
    if(r[10]?.length||r[11]?.length||r[14]?.length||pitchStamp(r)!==q.original)return
  }
  return q
}

// One seam from B to A closes the upper ring. Each endpoint is an
// existing vertex, or is interpolated once and shared by both shells.
export function divideRoof(row,outline){
  const {a,b}=row,n=outline.length
  function point(k){
    const i=k>>8,t=(k&255)/256
    const p=outline[i]
    if(!t)return p
    const q=outline[(i+1)%n]
    return [p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]
  }
  const A=point(a),B=point(b)
  function ring(l,r,p,q){
    if(r<l)r+=256*n
    const part=[p]
    for(let i=1+(l>>8);i<=((r-1)>>8);i++)part.push(outline[i%n])
    part.push(q)
    return part
  }
  // An upper return can step into a lower wing and then turn back
  // inside the plan. Share its corners, in cm relative to the first
  // joint, between both roof meshes and the opening sampler.
  if(row.turns){
    const bends=row.turns.map(([x,z])=>[B[0]+x*.01,B[1]+z*.01])
    const high=ring(a,b,A,B).concat(bends)
    const low=ring(b,a,B,A).concat(bends.slice().reverse())
    const chain=[B,...bends,A],path=low.flat(),upper=high.flat()
    const nearest=(line,x,z)=>{
      let gap=Infinity
      for(let i=1;i<line.length;i++)
        gap=Math.min(gap,nearSegment(x,z,...line[i-1],...line[i]))
      return gap
    }
    const distance=(x,z)=>{
      const gap=Math.sqrt(nearest(chain,x,z))
      // Exactly on an outer wall, use that wing rather than the
      // winding test's arbitrary choice at a boundary vertex.
      if(within(path,x,z))return -gap
      if(within(upper,x,z))return gap
      return nearest(low,x,z)<nearest(high,x,z)?-gap:gap
    }
    return {high,low,distance}
  }
  const dx=A[0]-B[0],dz=A[1]-B[1],span=Math.hypot(dx,dz)
  const distance=(x,z)=>((x-A[0])*dz-(z-A[1])*dx)/span
  return {high:ring(a,b,A,B),low:ring(b,a,B,A),distance}
}

export function tierHeight(row,outline){
  const {high:plan,distance}=divideRoof(row,outline)
  const sample=p=>p.survey?measuredHeight(p.survey,outline,p.wall):()=>p.wall
  const high=sample(row.high),low=sample(row.low)
  if(row.gable){
    const joint=divideRoof(row.gable,plan),front=sample(row.gable)
    return (x,z)=>distance(x,z)<0?low(x,z):joint.distance(x,z)<0?front(x,z):high(x,z)
  }
  return (x,z)=>distance(x,z)>=0?high(x,z):low(x,z)
}
