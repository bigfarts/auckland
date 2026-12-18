import {schoolEntries,schoolFlights} from './school-grounds-data.js'
import {edge,datum,nativeGrid} from './contours.js'

// One shared section drives the rendered risers, approach grade and
// first-person floor. The mapped way defines +u up, +v to the right.
const cells=new Map(),pages=new Map()
const key=(x,z,span)=>Math.floor(x/span)*65536+Math.floor(z/span)
const clip=(u,l,r)=>Math.min(r,Math.max(l,u))
const mix=(a,b,d)=>a+(b-a)*d

function add(index,cell,item){
  let list=index.get(cell)
  if(!list)index.set(cell,list=[])
  list.push(item)
}

function sections(flights){
  const result=[]
  const [a,,floor,,left,right]=flights[0]
  let end=a-1.29,y=floor,l=left,r=right
  for(const [start,top,low,high,min,max,count,sides] of flights){
    result.push({start:end,top:start,low:y,high:low,l,r,min,max,count:0})
    result.push({start,top,low,high,l:min,r:max,min,max,count,sides})
    end=top;y=high;l=min;r=max
  }
  result.push({start:end,top:end+1.2,low:y,high:y,l,r,min:l,max:r,count:0})
  return result
}

export const schoolWalks=[]
for(const [id,x,z,a,c,rail,paths] of schoolFlights){
  const span=Math.hypot(a-x,c-z),tx=(a-x)/span,tz=(c-z)/span
  for(const flights of paths){
    const parts=sections(flights)
    const corners=[]
    for(const {start,top,l,r,min,max} of parts)
      for(const [u,v] of [[start,l],[start,r],[top,min],[top,max]])
        corners.push([x+tx*u-tz*v,z+tz*u+tx*v])
    const xs=corners.map(k=>k[0]),zs=corners.map(k=>k[1])
    const xmin=Math.min(...xs),xmax=Math.max(...xs),zmin=Math.min(...zs),zmax=Math.max(...zs)
    const entry={id,x,z,tx,tz,rail,parts,xmin,xmax,zmin,zmax}
    schoolWalks.push(entry)
    for(let i=Math.floor(xmin/32);i<=Math.floor(xmax/32);i++)
      for(let j=Math.floor(zmin/32);j<=Math.floor(zmax/32);j++)add(cells,i*65536+j,entry)
    for(let i=Math.floor((xmin-4)/1200);i<=Math.floor((xmax+4)/1200);i++)
      for(let j=Math.floor((zmin-4)/1200);j<=Math.floor((zmax+4)/1200);j++)add(pages,i*65536+j,entry)
  }
}

export function schoolFloor(x,z,prior=null){
  const cell=cells.get(key(x,z,32))
  if(!cell)return null
  for(const p of cell){
    const a=x-p.x,b=z-p.z,u=a*p.tx+b*p.tz,v=b*p.tx-a*p.tz
    for(const {start,top,low,high,l,r,min,max,count} of p.parts){
      if(u<start||u>top)continue
      const t=(u-start)/(top-start)
      if(v<mix(l,min,t)||v>mix(r,max,t))break
      const y=mix(low,high,count?Math.floor(t*count+.5)/count:t)
      if(prior==null||Math.abs(prior-y)<1.34)return y
      break
    }
  }
  return null
}

// The wall polygon often follows the edge of the roof. Permit a walk
// through the surveyed opening only, ending on its short top landing.
// Unconfirmed OSM door hints do not create openings through a building.
export function schoolPortico(id,x,z,r){
  const doors=schoolEntries[id]
  if(!doors)return false
  for(const [a,b,nx,nz,w] of doors){
    const u=(x-a)*nx+(z-b)*nz,v=(z-b)*nx-(x-a)*nz
    if(u>=-.53&&u<2.72&&Math.abs(v)<w*.5-r)return true
  }
  return false
}

function support(p,x,z,coarse=false){
  const a=x-p.x,b=z-p.z,u=a*p.tx+b*p.tz,v=b*p.tx-a*p.tz
  const parts=p.parts
  if(u<parts[0].start-2||u>parts.at(-1).top+2)return
  let closest
  for(const q of parts){
    closest=q
    if(q.top>=u)break
  }
  const {start,top,low,high,l,r,min,max,count}=closest
  const t=clip((u-start)/(top-start),0,1)
  const along=Math.max(parts[0].start-u,u-parts.at(-1).top,0)
  const side=Math.max(mix(l,min,t)-v,v-mix(r,max,t),0)
  const d=Math.hypot(along,side)
  if(d>=2.61)return
  // Retain enough room at every upstand for a metre triangle to span a
  // change of grade without cutting across a nosing.
  let gap=.037
  for(const ramp of parts){
    if(!ramp.count)continue
    const slope=(ramp.high-ramp.low)/(ramp.top-ramp.start)
    // At a coarse post a triangle can span a full half-diagonal
    // beyond the foot of the flight. Shared seam posts must accommodate
    // both resolutions so the skirt stays below every nosing.
    const post=x%120===0||z%120===0
    if(coarse||post){
      const at=u-ramp.start
      const width=Math.max(0,1-Math.abs(at-1.48)/2.42)
      const trough=.132+(coarse?Math.SQRT2:1)*slope
      if(width>0)gap=Math.max(gap,trough*Math.min(1,width*1.89))
    }
    const inside=u>=ramp.start&&u<ramp.top
    const heel=1-Math.min(1,Math.abs(u-ramp.start)/1.54)
    const near=Math.max(ramp.start-u,u-ramp.top,0)
    gap=Math.max(gap,.114*(inside?1:Math.max(0,1-near/1.12))+Math.max(.224,.67*slope-.046)*heel)
  }
  return {d,y:mix(low,high,t)-.132-gap}
}

// Match the metre surface once at archive decode. The already adjusted
// native mesh is transferred to workers without applying the blend again.
export function schoolGrade(i,j,mesh){
  const page=pages.get(i*65536+j)
  if(!page||!nativeGrid(mesh))return
  const samples=new Map()
  for(const p of page){
    const endX=Math.min(1200,Math.ceil(p.xmax+3)-1200*i)
    const endZ=Math.min(1200,Math.ceil(p.zmax+3)-1200*j)
    for(let z=Math.max(0,Math.floor(p.zmin-3)-1200*j);z<=endZ;z++)
      for(let x=Math.max(0,Math.floor(p.xmin-3)-1200*i);x<=endX;x++){
        const k=z*edge+x,q=support(p,x+i*1200,z+j*1200)
        if(q&&q.d<(samples.get(k)?.d??Infinity))samples.set(k,q)
      }
  }
  for(const [k,{d,y}] of samples){
    const w=clip((2.61-d)/1.39,0,1)
    mesh[k]=Math.round(mix(mesh[k],(y-datum)*64,w*w*(3-2*w)))
  }
}

export function coarseStairHeight(x,z,ground){
  const ranges=pages.get(key(x,z,1200))
  if(!ranges||x%120===0||z%120===0)return ground
  let nearest
  for(const p of ranges){
    const q=support(p,x,z,true)
    if(q&&q.d<(nearest?.d??Infinity))nearest=q
  }
  if(!nearest)return ground
  return Math.min(ground,mix(ground,nearest.y,clip((2.61-nearest.d)/.86,0,1)))
}

export function stairSurface(b,heights,n,step){
  if(step!==2)return
  const page=pages.get(key(b.cx,b.cz,1200))
  if(!page)return
  for(const p of page){
    if(p.xmax+3<b.ox||p.xmin-3>b.ox+b.size||p.zmax+3<b.oz||p.zmin-3>b.oz+b.size)continue
    const x1=Math.min(n-2,Math.ceil((p.xmax+3-b.ox)/step))
    const z1=Math.min(n-2,Math.ceil((p.zmax+3-b.oz)/step))
    for(let j=Math.max(1,Math.floor((p.zmin-3-b.oz)/step));j<=z1;j++)
      for(let i=Math.max(1,Math.floor((p.xmin-3-b.ox)/step));i<=x1;i++){
        const k=j*n+i
        heights[k]=coarseStairHeight(b.ox+i*step,b.oz+j*step,heights[k])
      }
  }
}
