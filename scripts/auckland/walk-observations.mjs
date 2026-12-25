// Source controls for the optional pedestrian relief groups. Browser
// code only sees the final signed 1/64 m deltas in Auckland-data.
import records from './walk-grade-data.js'
import {laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {nativeGrid,datum} from '../../src/auckland/contours.js'
import {vergeLanes,usableRoad} from '../../src/auckland/streetscape-verge.js'
import {streetFootway,restoredWalks} from '../../src/auckland/streetscape-walkway.js'
import {surveyedOffsets} from '../../src/auckland/streetscape-widths.js'
import commercial from '../../src/auckland/streetscape-berm-offsets.js'
import berm from '../../src/auckland/streetscape-berm-paths.js'
import kerb from '../../src/auckland/streetscape-kerb-walks.js'

const measured=new Map([...commercial,...berm,...kerb,...surveyedOffsets])
export function* walkingLanes(world,s){
  for(const r of world.segments(s.x+600,s.z+600,600)){
    const tagged=usableRoad(r)&&r.flags&768&&!(r.flags&94)
    const explicit=streetFootway(r)
    if(!tagged&&!explicit)continue
    const lanes=explicit?restoredWalks(world,r):vergeLanes(r)
    for(const l of lanes.length?lanes:explicit?[r]:[]){
      const {ax,az,bx,bz,half}=l
      const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
      if(l.join||half<.62||half>1.25||length<3.8)continue
      const id=((ax-r.ax)*r.tz-(az-r.az)*r.tx>0?1:-1)*r.id
      const kind=explicit?'mapped':measured.has(id)?'measured':'tagged'
      const n=Math.ceil(length/.31)
      let stamp=laneStamp(r.r)
      for(const q of [ax,az,bx,bz,half])stamp=Math.imul(stamp^Math.round(q*100),16777619)
      yield {id,kind,ax,az,bx,bz,half,length,tx:dx/length,tz:dz/length,n,step:length/n,stamp:stamp>>>0}
    }
  }
}

// Bind every reading to both the original road and the current path.
// Joins or changes on the other side do not invalidate unrelated rows.
export function observedLanes(world,s){
  const source=records[s.i+'_'+s.j]
  if(!source||!nativeGrid(s.mesh))return []
  const lanes=new Map()
  for(const q of walkingLanes(world,s))lanes.set(q.id+'/'+q.stamp,q)
  const out=[]
  for(const [id,stamp,first,end,points] of source){
    const lane=lanes.get(id+'/'+stamp)
    if(lane&&end<=lane.n)out.push({lane,first,end,points})
  }
  return out
}

export function fitObservedLanes(world,s,changes){
  const rows=observedLanes(world,s)
  if(!rows.length)return
  const occupied=new Set(changes.map(([k])=>k))
  for(const {points} of rows){
    let valid=true
    for(let i=0;i<points.length;i+=3){
      const k=points[i]
      if(occupied.has(k)||s.mesh[k]+datum*64!==points[i+1])valid=false
    }
    if(!valid)continue
    for(let i=0;i<points.length;i+=3){
      const k=points[i]
      changes.push([k,points[i+2]])
      occupied.add(k)
    }
  }
}
