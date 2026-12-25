// LINZ 2024 surface and terrain heights rule out some of the shallow
// cantilevers in the house generator. An observation belongs to one span
// at one elevation. A revised footprint or a new opening layout invalidates it.
import {structureStamp} from './architecture-plan-stamp.js'
import {pitchStamp} from './architecture-hips.js'
import {bandSurvey} from './architecture-band-plan.js'
import {hasEntry} from './architecture-entrances.js'
import {measuredSides} from './architecture-street-cladding.js'
import {clearances} from './architecture-balcony-sites.js'
import {stripClearances} from './architecture-balcony-strips.js'

// A measured height step can still carry inferred upstairs openings.
// Only those automatic roofs may use a clearance. Bind every return,
// joint and slope, including sections that share one outer wall. Round
// trig results from the local axes before comparing across browsers.
export function balconyStamp(m,group=bandSurvey(m.r)){
  if(!group)return structureStamp(m.r)
  if(!group.stepped||group.sections.elevation||hasEntry(m)||measuredSides(m))return
  const parts=[group.edge,!!group.graded,!!group.shortStep,group.sections]
  const key=JSON.stringify(parts,(_,v)=>Number.isFinite(v)?Math.round(v*1e6):v)
  let h=pitchStamp(m.r)
  for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619)
  return h>>>0
}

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

export function clearSpans(m){
  const {id,r,s}=m,q=clearances.get(id)??stripClearances.get(id)
  if(!q||q[0]!==s.i||q[1]!==s.j)return
  const stamp=balconyStamp(m)
  if(stamp!=null&&q[2]===balconyPlan(s.i,s.j,stamp,r[3],r[4],r[6],r[7]))return q
}

export function lowReturns(b,spans,x,y,w){
  if(!spans)return false
  const v=b.worldPoint(x,y,0),m=b.m.elements
  return spans.includes(balconySpan(v.x,v.z,v.y,m[8],m[10],w),3)
}
