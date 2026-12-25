// Symonds St. +u along the building looking towards the cemetery,
// +v towards the kerb. Elevations use the same datum as the park slabs.
import {structureStamp} from './architecture-plan-stamp.js'

export const tram={id:-372927268,stamp:2202769403,axis:[1239.295,206.291,2.045],deck:72.369}
const [x0,z0,a]=tram.axis,c=Math.cos(a),s=Math.sin(a)
const fit=r=>r[0]===tram.id&&structureStamp(r)===tram.stamp
const screens=new WeakMap(),current=new WeakMap()
const uv=(x,z)=>[(x-x0)*c+(z-z0)*s,(z-z0)*c-(x-x0)*s]

export function screenWalls(r){return screens.get(r)??[]}

// The archive has the two original curved walls, with no height or
// finish. Keep their actual centrelines including the small asymmetry.
// Transfer a wall to the building only on the exact old unsigned line.
export function tramApproach(tile){
  const r=tile.b.find(fit)
  if(!r||!tile.l)return
  const arcs=[]
  tile.l=tile.l.filter(([kind,style,finish,q])=>{
    if(kind!==5||style||finish||q.length!==14)return true
    const stamp=q.reduce((h,t)=>Math.imul(h^t,16777619),2166136261)>>>0
    if(stamp!==945812515&&stamp!==1693998962)return true
    const path=[]
    for(let i=0;i<q.length;i+=2)path.push(uv(1200+.1*q[i],.1*q[i+1]))
    arcs.push(path)
    return false
  })
  if(arcs.length)screens.set(r,arcs)
}

export function shelterFloor(x,z,world){
  if(Math.abs(x-x0)>7||Math.abs(z-z0)>8)return null
  const [u,v]=uv(x,z)
  if(v>2.59||!(Math.abs(u)<1.56&&v>=-.19||Math.abs(u)>4.56&&Math.abs(u)<6.49&&v>=1.02))return null
  const tile=world?.at?.(x0,z0)
  if(!tile?.b)return null
  if(!current.has(tile))current.set(tile,tile.b.some(fit))
  return current.get(tile)?tram.deck:null
}

export const shelterVolumes=[tram.id,tram.axis,[
  [-4.88,-2.64,4.88,-.19,69.97,75.11],
  [-4.88,-.19,-1.54,2.4,69.97,75.23],
  [1.54,-.19,4.88,2.4,69.97,75.23],
  [-1.54,-.19,1.54,2.4,74.87,75.58],
  [-1.34,-2.64,1.34,2.4,75.11,76.37],
  [-1.71,2.09,1.71,2.4,75.58,76.93],
  [-2.94,2.4,2.94,4.9,75.18,75.52]
]]

// Side plates and fascia define the low point, not the arched skin.
export const tramCanopy={
  cx:x0-2.376*s,cz:z0+2.376*c,nx:-s,nz:c,w:5.916,projected:2.566,under:75.052
}

export const gable=[[-4.88,75.266],[-2.68,74.95],[0,76.52],[2.68,74.95],[4.88,75.266]]
export const cover=v=>73.10676+1.38405*v-.194167*v*v

// The dark footpath fills the two side approaches and this entire
// short stretch of kerb, including the usual strip of grass.
export function shelterApron(g,b,colour){
  const tile=b.region.at(x0,z0)
  if(!tile?.b.some(fit))return
  g.save()
  g.transform(c,s,-s,c,x0,z0)
  g.fillStyle=colour
  g.fillRect(-6.535,1.12,13.473,4.851)
  g.restore()
}
