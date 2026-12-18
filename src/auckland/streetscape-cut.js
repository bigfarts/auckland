import {surfaceAt} from './archive.js'
import {retainingIndex,shelf} from './streetscape-retaining.js'
import {retainingFace} from './streetscape-revetment.js'
import {approachGrade,parnellApproach} from './station-earthworks.js'

// Split only the triangles actually crossed by a change of grade. Each
// shared grid edge gets two vertices at the same plan position, one on
// each level. The pavement mask and colour channels are continuous in
// plan. The daylight normals come from one side of the break only.
const key=(a,b)=>a<b?a*65536+b:b*65536+a
const mix=(a,b,t)=>a+t*(b-a)

function crossings(b,s,index,n,step){
  const {ox,oz,size}=b
  // One extra cell on each side tells us whether a split ending at a
  // boundary continues through the neighbouring block. Both owners
  // taper a dead end to their common elevation, avoiding hairline gaps.
  const hits=new Map(),stride=n+2
  for(const e of index.edges){
    const {a,b:c,dx,dz}=e
    if(a.x<ox-step&&c.x<ox-step||a.z<oz-step&&c.z<oz-step||
      a.x>ox+size+step&&c.x>ox+size+step||a.z>oz+size+step&&c.z>oz+size+step)continue
    const x=(a.x-ox)/step,z=(a.z-oz)/step
    // Cross x=k, z=k and x+z=k. Include the start and omit the end,
    // assigning a crossing on a shared survey station to just one span.
    function trace(u,d,kind){
      if(Math.abs(d)<1e-8)return
      for(let k=Math.ceil(Math.min(u,u+d));k<=Math.max(u,u+d);k++){
        const t=(k-u)/d
        if(t<0||t>=1)continue
        const v=x+t*dx/step,w=z+t*dz/step
        const i=kind===0?k:Math.floor(v),j=kind===1?k:Math.floor(w)
        if(i< -1||j< -1||i>n||j>n||i===n&&kind!==0||j===n&&kind!==1)continue
        const outside=i<0||j<0||i>=n||j>=n||i===n-1&&kind!==0||j===n-1&&kind!==1
        const start=(j+1)*stride+i+1+(kind===2?1:0),end=start+(kind===0?stride:kind===1?1:stride-1)
        const from=j*n+i+(kind===2?1:0),to=j*n+i+(kind===1?1:n)
        const f=kind===1?v-i:w-j
        const px=ox+v*step,pz=oz+w*step
        const raw=surfaceAt(s,px,pz)
        const hi=shelf(e,t,true,raw),base=shelf(e,t,false,raw)
        const lo=parnellApproach(px,pz)?approachGrade(b.region,px,pz,base,true):base
        const k0=key(start,end),prev=hits.get(k0)
        if(prev&&prev.hi-prev.lo>=hi-lo)continue
        const towardHigh=kind===0?e.nz:kind===1?e.nx:e.nz-e.nx
        hits.set(k0,{from,to,f,x:px,z:pz,hi,lo,upper:towardHigh<0,
          nx:e.nx,nz:e.nz,u:a.u+e.len*t,spec:e.spec,guard:e.guard,
          west:e.west,overhang:e.west?mix(a.overhang,c.overhang,t):0,
          start,outside,used:0,rails:0})
      }
    }
    trace(x,dx/step,0)
    trace(z,dz/step,1)
    trace(x+z,(dx+dz)/step,2)
  }
  return hits
}

function triangle(row,hits,id,cuts){
  const [a,c,d]=row
  const p=hits.get(key(a,c)),q=hits.get(key(c,d)),r=hits.get(key(d,a))
  let first,second,i
  if(p&&r&&!q){first=p;second=r;i=0}
  else if(q&&p&&!r){first=q;second=p;i=1}
  else if(r&&q&&!p){first=r;second=q;i=2}
  else return
  const high=first.start===row[i]?first.upper:!first.upper
  if(high!==(second.start===row[i]?second.upper:!second.upper))return
  first.used++;second.used++
  cuts.push([id,i,first,second,high])
}

function slope(q,heights,slopes,step,n){
  // Central differencing across a high wall puts the face normal on
  // the horizontal pavement. Differentiate to the lip on each side.
  const axis=q.to-q.from===n?1:0
  if(!axis&&q.to-q.from!==1)return
  for(const upper of [true,false]){
    const start=q.upper===upper,p=start?q.from:q.to
    const d=start?q.f:q.f-1
    const h=upper?q.hi:q.lo
    const value=(heights[p]-h)/(step*(Math.abs(d)>.09?d:start?.09:-.09))
    slopes[p*2+axis]=Math.round(1024*Math.max(-1.29,Math.min(1.29,value)))
  }
}

function partition(b,heights,slopes,n,step,point){
  const s=b.region.at(b.cx,b.cz),index=retainingIndex(b.region,s)
  if(!index)return null
  const hits=crossings(b,s,index,n,step)
  if(hits.size<2)return null
  const stride=n+2,cuts=[],rim=[],points=[],cells=new Set()
  for(const q of hits.values()){
    if(q.outside)continue
    const u=q.from%n,v=Math.floor(q.from/n)
    for(let i=u-1;i<=u;i++){
      for(let j=v-1;j<=v;j++)cells.add((j+1)*stride+i+1)
    }
    if(point)for(const p of [q.from,q.to])if(heights[p]===undefined){
      heights[p]=point(b.ox+p%n*step,b.oz+Math.floor(p/n)*step)
    }
  }
  for(const p of [...cells].sort((a,c)=>a-c)){
    const i=p%stride-1,j=Math.floor(p/stride)-1,id=2*(j*(n-1)+i)
    const rows=i<0||j<0||i>=n-1||j>=n-1?rim:cuts
    triangle([p,p+stride,p+1],hits,id,rows)
    triangle([p+stride,p+stride+1,p+1],hits,id+1,rows)
  }
  if(!cuts.length)return null
  for(const cut of cuts)cut[2].active=cut[3].active=true
  for(const q of hits.values()){
    if(!q.active)continue
    // At an open end or very tight return the neighbouring triangle can
    // be untouched. Taper to the old edge there, leaving no light leak.
    if(q.used===1)q.hi=q.lo=mix(heights[q.from],heights[q.to],q.f)
    else if(slopes)slope(q,heights,slopes,step,n)
    q.id=points.length
    points.push([q.from,q.to,q.f,q.hi,q.lo,q.upper])
  }
  if(!point)for(const list of [cuts,rim])for(const cut of list){
    const a=cut[2],c=cut[3]
    if(!(a.guard||c.guard)||Math.max(a.hi-a.lo,c.hi-c.lo)<1.07)continue
    a.rails++;c.rails++
  }
  for(const cut of cuts){
    const a=cut[2],c=cut[3]
    if(!point)retainingFace(b,a,c)
    cut[2]=a.id;cut[3]=c.id
  }
  return {points,cuts}
}

export function retain(b,heights,slopes,n,step){
  return partition(b,heights,slopes,n,step)
}

// Block jobs for trees and street furnishings do not own a terrain
// packet. Reconstruct only the intersected edges, at most once per
// ground tile touched by a block, without allocating the entire grid.
export function localCuts(b,x,z,step,point){
  const ox=Math.floor(x/120)*120,oz=Math.floor(z/120)*120
  const key=ox*32768+oz,cache=b.wallSamplers??=new Map()
  const n=120/step+1
  if(!cache.has(key)){
    const block={ox,oz,cx:ox+60,cz:oz+60,size:120,region:b.region}
    const heights=[]
    const packet=partition(block,heights,null,n,step,point)
    cache.set(key,cutSampler(packet,heights,n))
  }
  const sample=cache.get(key)
  if(!sample)return
  const i=(x-ox)/step,j=(z-oz)/step
  const u=Math.floor(i),v=Math.floor(j)
  return sample((v*(n-1)+u)*2+(i+j-u-v>1?1:0),i,j)
}

function row(id,n,i){
  const k=id>>1,p=k+Math.floor(k/(n-1))
  return (id&1?[p+n,p+n+1,p+1]:[p,p+n,p+1])[i%3]
}

// Interpolate the exact split triangles under the physical kerbs. The
// rest of the worker stays on the fast regular-grid height sampler.
export function cutSampler(packet,heights,n){
  if(!packet)return null
  const cells=new Map()
  const at=p=>[p%n,Math.floor(p/n),heights[p]]
  const hit=(id,upper)=>{
    const [a,c,t,hi,lo]=packet.points[id]
    // The GPU uses the rounded local coordinates, not a double-precision
    // cut line. Thin triangles near a grid point are sensitive to this.
    return [Math.fround(mix(a%n,c%n,t)),Math.fround(mix(Math.floor(a/n),Math.floor(c/n),t)),upper?hi:lo]
  }
  for(const [id,i,a,c,high] of packet.cuts){
    const u=at(row(id,n,i)),v=at(row(id,n,i+1)),w=at(row(id,n,i+2))
    const left=hit(a,!high),right=hit(c,!high)
    cells.set(id,[[u,hit(a,high),hit(c,high)],[v,w,right],[v,right,left]])
  }
  const sample=(faces,x,z)=>{
    if(!faces)return
    for(const [a,c,d] of faces){
      const dx=c[0]-a[0],dz=c[1]-a[1],u=d[0]-a[0],v=d[1]-a[1]
      const det=dx*v-dz*u
      if(Math.abs(det)<1e-12)continue
      const t=((x-a[0])*v-(z-a[1])*u)/det,r=((z-a[1])*dx-(x-a[0])*dz)/det
      if(t>=-1e-7&&r>=-1e-7&&t+r<=1.0000001)return a[2]*(1-t-r)+t*c[2]+r*d[2]
    }
  }
  return (id,x,z)=>{
    const faces=cells.get(id)
    if(!faces)return
    // The float32 intersection on x+z=k can shift a few microns into
    // this triangle. The adjacent triangle then owns the point. Falling
    // back to the unsplit grid would sample a ramp through the wall.
    return sample(faces,x,z)??sample(cells.get(id^1),x,z)
  }
}

export function splitGround(src,{points,cuts}){
  const v=src.raised.length/2,extra=points.length*4
  const Count=2*v+extra>65535?Uint32Array:Uint16Array
  const index=new Count(src.index.length+cuts.length*12)
  const out={index}
  const hit=(band,id,upper)=>2*v+((band*points.length+id)*2)+(upper?1:0)
  for(const key of ['positions','uv','raised','metric','colour','normals']){
    const old=src[key],dim=old.length/(2*v)
    const data=out[key]=new old.constructor(old.length+extra*dim)
    data.set(old)
    for(let j=0;j<points.length;j++){
      const [a,c,f,hi,lo,high]=points[j]
      for(let band=0;band<2;band++)for(let l=0;l<2;l++){
        const h=hit(band,j,l)*dim,left=(a+v*band)*dim,right=(c+v*band)*dim
        for(let k=0;k<dim;k++){
          if(key==='positions'&&k===1)data[h+k]=(l?hi:lo)+.132*band
          else if(key==='normals')data[h+k]=old[(high===!!l?left:right)+k]
          else data[h+k]=mix(old[left+k],old[right+k],f)
        }
      }
    }
  }
  let offset=0
  for(let band=0;band<2;band++){
    const base=band*src.index.length/2
    let at=base
    for(const [id,i,a,c,high] of cuts){
      const k=id*3+base
      index.set(src.index.subarray(at,k),offset)
      offset+=k-at
      const u=src.index[k+i],w=src.index[k+(i+2)%3],v=src.index[k+(i+1)%3]
      const left=hit(band,a,!high),right=hit(band,c,!high)
      index.set([u,hit(band,a,high),hit(band,c,high),v,w,right,v,right,left],offset)
      offset+=9;at=k+3
    }
    const end=base+src.index.length/2
    index.set(src.index.subarray(at,end),offset)
    offset+=end-at
  }
  return out
}
