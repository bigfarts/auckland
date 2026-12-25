// Albany Memorial Library, looking through the stone arch. Heights are
// NZVD2016. The earlier 3-storey volume included leaves and part of the
// rear lawn, while the 1922 building has a single timbered upper band.
import {structureStamp,laneStamp} from './architecture-plan-stamp.js'

export const library={
  id:-538432813,stamp:4196719412,axis:[-4471.119,-14534.488,2.5433],
  rear:-.401,front:3.856,half:3.797,deck:22.952,
  landing:5.644,tread:.288,rise:.134,gate:17.057
}

const [x,z,t]=library.axis,c=Math.cos(t),s=Math.sin(t)
const fit=r=>r[0]===library.id&&structureStamp(r)===library.stamp
const current=new WeakMap()

export function applyLibrary({b,r}){
  const p=b.find(q=>q[0]===library.id)
  if(!p||p[3]!==99||p[4]!==110||p[7]!==3||p[10]?.length||p[11]?.length||structureStamp(p)!==3460373617)return
  // Keep the approach side first, including the two porch shoulders.
  p[1]=[3245,10616,3268,10600,3278,10616,3298,10602,3322,10637,3260,10680,3236,10645,3256,10631]
  p[3]=30
  p[4]=55
  p[5]=0x6b5a50
  p[7]=1
  // The terminal nodes remain coincident with the mapped footpath and
  // the stair. Centre the line under the arch before the bend outside.
  const path=r.find(q=>q[0]===1481242713)
  if(path&&laneStamp(path)===1291531332)
    path[7].splice(2,2,6381,21021,6396,21044,6435,21098)
}

export function libraryFloor(X,Z,world){
  if(Math.abs(X-x)>6||Math.abs(Z-z)>7)return null
  const u=(X-x)*c+(Z-z)*s,v=(Z-z)*c-(X-x)*s
  const {front,landing,tread,rise,deck}=library
  if(Math.abs(u)>1.083||v<front||v>landing+3*tread)return null
  const tile=world?.at?.(x,z)
  if(!tile?.b)return null
  if(!current.has(tile))current.set(tile,tile.b.some(fit))
  if(!current.get(tile))return null
  return deck-rise*Math.max(0,Math.ceil((v-landing)/tread))
}

export const libraryVolumes=[library.id,library.axis,[
  [-3.797,-.401,3.797,3.856,21.8,25.614],
  [-3.797,.301,3.797,3.485,25.614,26.414],
  [-3.797,.999,3.797,2.841,26.414,27.141],
  [-3.797,1.606,3.797,2.223,27.141,27.966],
  [-1.463,3.85,1.463,5.793,25.424,26.425],
  [-.548,3.84,.548,5.793,26.425,27.058],
  [-1.643,16.623,-.872,17.525,21.64,24.454],
  [.872,16.623,1.643,17.525,21.64,24.454],
  [-.872,16.623,.872,17.525,24.039,24.486]
]]

export const profile=[[-.591,25.533],[1.889,27.986],[4.462,25.527]]
