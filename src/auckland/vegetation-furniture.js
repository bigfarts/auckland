// The low planting and the street furniture are generated independently.
// Use the final fitted positions so that a moved seat or shelter still
// has a clear rear wall and room to board from either direction.
import {survey} from './streetscape-survey.js'
import {standingPads} from './streetscape-pads.js'
import {busStop} from './streetscape-stops.js'

function obstacles(block){
  const result=[]
  const {points}=survey(block,20)
  let pads=false
  for(const p of points){
    if(p.k>=22&&p.k<=45)pads=true
    if(p.k!==3)continue
    const q=busStop(block,p)
    if(!q)continue
    const {tx,tz,nx,nz}=q
    result.push({x:q.x,z:q.z,tx,tz,nx,nz,width:.195,lo:-.195,hi:.195})
    if(q.shelter){
      const d=q.compact?.52:.867
      result.push({x:q.centreX,z:q.centreZ,tx,tz,nx,nz,width:1.847,lo:-d,hi:d})
    }
  }
  if(pads)result.push(...standingPads(block,10))
  return result
}

export function touchesFurniture(site,x,z,radius){
  const pads=site.furniture??=obstacles(site.block)
  if(!pads.length)return false
  const r=radius+.163
  for(const p of pads){
    const dx=x-p.x,dz=z-p.z
    const u=Math.abs(dx*p.tx+dz*p.tz)-p.width
    if(u>=r)continue
    const v=dx*p.nx+dz*p.nz
    if(v<=p.lo-r||v>=p.hi+r)continue
    if(Math.max(u,0)**2+Math.max(p.lo-v,v-p.hi,0)**2<r*r)return true
  }
  return false
}
