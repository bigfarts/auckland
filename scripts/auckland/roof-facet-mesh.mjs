// Compare exact archived wall and roof vertices. The skyline is an independent
// request and has to work even when the corresponding street sheet is absent.
import assert from 'node:assert/strict'
import {withSeed} from '../../src/mesh.js'
import {District} from '../../src/auckland/batch.js'
import {homes,roofColour} from '../../src/auckland/homes.js'
import {hash} from '../../src/auckland/world.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {housePeriod,dwelling} from '../../src/auckland/architecture-front.js'
import {finishes} from '../../src/auckland/architecture-residence.js'
import {oldEnvelopes} from '../../src/auckland/architecture-recovery-far.js'
import {rays} from './roof-compound-surface.mjs'

export function locate(block,p,n){
  const count=block.readUInt32LE(0)
  if(!count)return
  const coords=block.subarray(8)
  let start=-1
  outer:for(let k=0;k+count<=n;k++){
    if(p[k]!==coords[0]||p[k+n]!==coords[count])continue
    for(let a=0;a<6;a++){
      if(!p.subarray(k+a*n,k+a*n+count).equals(coords.subarray(a*count,(a+1)*count)))continue outer
    }
    if(start!==-1)throw Error('Ambiguous skyline sequence')
    start=k
  }
  if(start>=0)return [start,count,shapeHash(p,n,start,count)]
}

export function archivedSpans(i,j,p,n,candidates){
  const fallback=new Map()
  // Some AKV2 cells predate the insertion of primary ridge surveys.
  // Require the same signed ring, grade, wall salt and page in both cases.
  for(const second of [false,true]){
    if(second)for(const q of candidates.values())q.implicit=!q.implicit
    for(const {first,end,r} of oldEnvelopes(i,j,p,n,undefined,candidates)||[]){
      if(!r?.[12]||r[12]!==candidates.get(r[0])?.pitch)continue
      assert(!fallback.has(r[0]),'Duplicate registered skyline '+r[0])
      fallback.set(r[0],[first,end-first,shapeHash(p,n,first,end-first)])
    }
  }
  return fallback
}

// Cast the same observations into walking geometry, including folded edges
// and caps, and into the quantised skyline. Work in the local page grid.
export function roofChecks(world){
  function palette(m){
    const {r,x,z,id}=m
    const far=r.slice()
    withSeed(hash(x,z,id),()=>{
      far[5]=roofColour(r[5])
      if((r[6]===9||dwelling(r))&&!landmark(x,z,id)){
        const p=finishes(m,housePeriod(world,m),far[5],true)
        far[9]=[p.body,p.salt,p.shed?10:p.period==='villa'?11:p.brick?15:p.bungalow?13:12]
      }
    })
    return far
  }
  function score(ray,data){
    const levels=ray.error()
    const err=data.map((q,k)=>Math.abs(levels[k]-q[2])).sort((a,b)=>a-b)
    return [err.reduce((a,b)=>a+b,0)/err.length,err[err.length>>1],err[Math.floor(err.length*.9)],Math.max(...levels)]
  }
  function walk(m,data,level=0){
    const {s,x,z}=m
    const b=new District(world,x-.01,z-.01,.02,level,1)
    homes(b)
    const ray=rays(data,'levels')
    for(const part of b.finish().parts)ray.mesh(part.p,part.i,b.ox-s.x,b.oz-s.z)
    return score(ray,data)
  }
  function sky(city,data){
    const ray=rays(data,'levels')
    ray.mesh(city.position,city.index,600,600,1/32)
    return score(ray,data)
  }
  return {palette,walk,sky}
}
