// Compare the same reserved cell centres with the old and revised geometry.
// The walking build includes the ridge cap and fittings. Skyline positions
// are signed 1/32 m values around the centre of the active page.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {District} from '../../src/auckland/batch.js'
import {corners,edges,openingHeight} from '../../src/auckland/roofs.js'
import {pathBounds,hash} from '../../src/auckland/world.js'
import {residence} from '../../src/auckland/architecture-residence.js'
import {withSeed} from '../../src/mesh.js'
import {blocks,outlook} from '../../src/auckland/outlook-build.js'

export function observations(path){
  return new Map(gunzipSync(readFileSync(path)).toString().trim().split('\n').map(row=>JSON.parse(row)))
}

// Do not trade a survey datum difference for a differently shaped roof.
// Look for an improvement with the mean residual removed independently
// and test both possible signs of a decimetre vertical discrepancy.
function stable(s,old,row,data){
  const heights=r=>openingHeight({s,r},edges(corners(r[1],s)))
  const a=heights(old),b=heights(row),n=data.length
  let prior=0,next=0,hi=0,lo=0
  const samples=[]
  for(const [i,j,y] of data){
    const x=s.x+i+.5,z=s.z+j+.5,h=y-row[2]*.1
    const p=a(x,z)-h,q=b(x,z)-h
    hi+=Math.abs(p+.1)-Math.abs(q+.1)
    lo+=Math.abs(p-.1)-Math.abs(q-.1)
    prior+=p;next+=q
    samples.push([p,q])
  }
  if(Math.min(hi,lo)<0||old[12]?.length&&Math.abs(prior-next)>.145*n)return false
  let gain=0
  for(const [p,q] of samples)gain+=Math.abs(p-prior/n)-Math.abs(q-next/n)
  return gain>.024*n
}

// The input points are on a regular grid, so a triangle needs to test
// just the sample centres in its horizontal bounds.
export function rays(data,returns=false){
  const hits=new Float64Array(data.length).fill(-Infinity)
  const xs=data.map(q=>Math.floor(q[0])),zs=data.map(q=>Math.floor(q[1]))
  const x0=Math.min(...xs),z0=Math.min(...zs),centre=returns?0:.5
  const nx=Math.max(...xs)-x0+1,nz=Math.max(...zs)-z0+1
  // Dense controls can have several distinct hits within a metre.
  const keys=new Int32Array(nx*nz).fill(-1),next=new Int32Array(data.length)
  for(let k=0;k<data.length;k++){
    const cell=(zs[k]-z0)*nx+xs[k]-x0
    next[k]=keys[cell]
    keys[cell]=k
  }
  const start=returns?Math.floor:Math.ceil
  function mesh(position,index,x,z,scale=1){
    for(let k=0;k<index.length;k+=3){
      const a=index[k]*3,b=index[k+1]*3,c=index[k+2]*3
      const p=position
      const ax=x+p[a]*scale-x0-centre,az=z+p[a+2]*scale-z0-centre
      const ux=(p[b]-p[a])*scale,uz=(p[b+2]-p[a+2])*scale
      const vx=(p[c]-p[a])*scale,vz=(p[c+2]-p[a+2])*scale
      const det=ux*vz-uz*vx
      if(Math.abs(det)<1e-9)continue
      const i0=Math.max(0,start(ax+Math.min(0,ux,vx)))
      const i1=Math.min(nx-1,ax+Math.max(0,ux,vx))
      if(i0>i1)continue
      const j0=Math.max(0,start(az+Math.min(0,uz,vz)))
      const j1=Math.min(nz-1,az+Math.max(0,uz,vz))
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
        for(let q=keys[j*nx+i];q>=0;q=next[q]){
          const dx=data[q][0]-x0-ax,dz=data[q][1]-z0-az
          const u=(dx*vz-dz*vx)/det
          const v=(ux*dz-uz*dx)/det
          if(u< -1e-5||v< -1e-5||u+v>1.00001)continue
          const y=p[a+1]+u*(p[b+1]-p[a+1])+v*(p[c+1]-p[a+1])
          hits[q]=Math.max(hits[q],scale*y)
        }
      }
    }
  }
  function error(){
    if(returns==='levels')return hits
    if(returns)return Array.from(hits,(y,k)=>Math.abs(y-data[k][2]))
    let sum=0
    for(let k=0;k<hits.length;k++)sum+=Math.abs(hits[k]-data[k][2])
    return sum
  }
  return {mesh,error}
}

function walking(world,s,r,data,returns){
  const m={s,r,id:r[0],...pathBounds(r[1],.1,s.x,s.z)}
  const outline=corners(r[1],s)
  const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
  withSeed(hash(m.x,m.z,m.id),()=>residence(b,m,outline,edges(outline),r[2]*.1,null,r[5]))
  const ray=rays(data,returns)
  for(const part of b.finish().parts)ray.mesh(part.p,part.i,b.ox-s.x,b.oz-s.z)
  return ray.error()
}

function skyline(s,data,city,indices,returns){
  const ray=rays(data,returns)
  if(indices)ray.mesh(city.position,indices,600,600,1/32)
  else{
    const xyz=city.position.map((v,k)=>Math.round((v-(k%3===0?s.x+600:k%3===2?s.z+600:0))*32))
    ray.mesh(xyz,city.index,600,600,1/32)
  }
  return ray.error()
}

export function roofComparison(points,world,s,raw,candidates,returns=false){
  const city=outlook(raw,false).city
  const belongs=new Int32Array(city.position.length/3).fill(-1)
  const parts=new Map()
  for(const {first,end,r} of candidates)if(r&&points.has(r[0])){
    belongs.fill(r[0],first,end)
    parts.set(r[0],[])
  }
  for(let k=0;k<city.index.length;k+=3){
    const id=belongs[city.index[k]]
    if(id>=0)parts.get(id).push(city.index[k],city.index[k+1],city.index[k+2])
  }
  return (old,row,far)=>{
    const data=points.get(row[0])
    if(!data)return null
    return [data.length,walking(world,s,old,data,returns),walking(world,s,row,data,returns),
      skyline(s,data,city,parts.get(row[0]),returns),
      skyline(s,data,blocks([[s.i,s.j,[far]]]),undefined,returns)]
  }
}

export function geometryCheck(points,world,s,raw,candidates){
  const compare=roofComparison(points,world,s,raw,candidates)
  return (old,row,far)=>{
    const data=points.get(row[0])
    if(!data||!stable(s,old,row,data))return null
    const [n,before,after,prior,next]=compare(old,row,far)
    if(!Number.isFinite(prior)||!(next+.015*n<prior))return null
    if(!Number.isFinite(before)||!(after+.015*n<before))return null
    return [n,before,after,prior,next]
  }
}
