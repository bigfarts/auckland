// Only the surface extends. Positions of gates, fixtures and steps
// are tied to the original path and do not move with its finish.
import {nearSegment} from './world-math.js'
import {vergeLanes,usableRoad} from './streetscape-verge.js'
import {streetFootway,restoredWalks} from './streetscape-walkway.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {approachReader} from './streetscape-observations.js'
import records from './streetscape-walk-end-data.js'

const record=approachReader(records)

export function* walkEdges(w,q){
  const p=q.foot
  for(const r of w.segments(p.bx,p.bz,14)){
    if(streetFootway(r)){
      yield {line:r,r}
      for(const line of restoredWalks(w,r))yield {line,r}
    }else if(usableRoad(r)&&r.id===q.road.id){
      for(const line of vergeLanes(r))yield {line,r}
    }
  }
}

// Bind the archived way AND the rendered edge. Part of its offset may
// depend on a neighbouring road or a separate survey of the grass berm.
export function edgeStamp(signature,r,line){
  let h=signature
  for(const n of [r.id,laneStamp(r.r),line.ax*100,line.az*100,line.bx*100,line.bz*100,line.half*100])
    h=Math.imul(h^Math.round(n),16777619)
  return h>>>0
}

export function overlap(p,line,end){
  const {ax,az,bx,bz,half}=p,dx=bx-ax,dz=bz-az
  const len=Math.hypot(dx,dz),tx=dx/len,tz=dz/len
  const side=d=>nearSegment(bx+tx*end+tz*d,bz+tz*end-tx*d,line.ax,line.az,line.bx,line.bz)
  return line.half>.22&&Math.max(side(-half),side(half))<(line.half-.087)**2
}

export function walkEnd(w,q,signature){
  if(!q.foot||!q.m?.s)return
  const pick=record(q.m)
  if(!pick||pick.code<36||pick.code>290)return
  const p=q.foot
  if(!p||p.joined||p.observed||p.entranceWalk!=null||p.lawnStart!=null||p.gateStation!=null||
    p.maskOnly||p.slot||p.slab||q.observed||q.yard||q.shared||q.unit||q.terraces)return
  const h=signature(q),end=pick.code*.01
  for(const {r,line} of walkEdges(w,q)){
    if(pick.stamp===edgeStamp(h,r,line)&&overlap(p,line,end))return end
  }
}
