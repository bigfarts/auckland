// LINZ 2024 surface and terrain heights rule out some of the shallow
// cantilevers in the house generator. An observation belongs to one span
// at one elevation. A revised footprint or a new opening layout invalidates it.
import {structureStamp} from './architecture-plan-stamp.js'
import {clearances} from './architecture-balcony-sites.js'
import {stripClearances} from './architecture-balcony-strips.js'

export function balconyPlan(i,j,stamp,wall,peak,kind,levels){
  let h=stamp
  for(const v of [i,j,wall,peak,kind,levels])h=Math.imul(h^v,16777619)
  return h>>>0
}

export function balconySpan(x,z,y,nx,nz,w){
  let h=2166136261
  for(const v of [x,z,y,100*nx,100*nz,w])h=Math.imul(h^Math.round(v*100+1e-6),16777619)
  return h>>>0
}

export function clearSpans({id,r,s}){
  const q=clearances.get(id)??stripClearances.get(id)
  if(q&&q[0]===s.i&&q[1]===s.j&&q[2]===balconyPlan(s.i,s.j,structureStamp(r),r[3],r[4],r[6],r[7]))return q
}

export function lowReturns(b,spans,x,y,w){
  if(!spans)return false
  const v=b.worldPoint(x,y,0),m=b.m.elements
  return spans.includes(balconySpan(v.x,v.z,v.y,m[8],m[10],w),3)
}
