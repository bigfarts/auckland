// A street registration includes every arm using a shared graph node
// and the survey rings either side. Keep all edits atomic per sheet.
import {laneStamp} from './architecture-plan-stamp.js'
import {applyKerbs} from './streetscape-road-fit.js'
import {registerWalkProfile} from './streetscape-sections.js'

// One road can include different real widths without any change
// in lane count. Keep its nominal width for routing. At the signed
// segments the pedestrian floor follows the registered seal instead.
const sealRanges=new WeakMap()
export function variableSeal(road){
  const range=sealRanges.get(road.r)
  return !!range&&road.vertex>=range[0]*2&&road.vertex<=range[1]*2
}

export function fitSurveyRuns(objects,{ways,rings=[],blades=[],crossings=[],ramps=[],cornerBars=[],throughWalks=[]}){
  if(!objects?.r||rings.length&&!objects.c)return false
  const jobs=[]
  for(const [id,stamp,name,change] of ways){
    const matches=objects.r.filter(r=>r[0]===id)
    const other=change?.pieces
    if(matches.length!==1+(other?.length??0))return false
    for(const code of other??[]){
      const i=matches.findIndex(q=>laneStamp(q)===code&&q[6]===name)
      if(i<0||code===stamp)return false
      matches.splice(i,1)
    }
    if(laneStamp(matches[0])!==stamp||matches[0][6]!==name)return false
    if(change)jobs.push([matches[0],change])
  }
  if(!applyKerbs(objects,rings))return false
  for(const [r,{width,flags,edits,walks,seal}] of jobs){
    if(width!=null)r[2]=width
    if(flags!=null)r[4]=flags
    if(edits)for(const [at,n,p] of edits)r[7].splice(at*2,n*2,...p)
    if(seal&&rings.length)sealRanges.set(r,seal)
    if(walks)registerWalkProfile(r[0],r[7],walks)
  }
  // Name boards, inventory notes and crossing markers have separate
  // provenance. Updated field surveys take precedence over the fit.
  for(const [x,z,u,w,labels,titles=labels] of blades){
    const slot=objects.s?.filter(row=>row[0]===x&&row[1]===z)
    if(slot?.length!==labels.length||!labels.every(t=>slot.some(r=>r[2]==='G-SNB'&&r[3]===t)))continue
    for(const row of slot){
      row[0]=u
      row[1]=w
      row[3]=titles[labels.indexOf(row[3])]
    }
  }
  for(const [x,z,u,w,note] of crossings){
    const slot=objects.p?.filter(r=>r[0]===2&&r[1]===x&&r[2]===z&&r[4]===note)
    if(slot?.length!==1)continue
    slot[0][1]=u
    slot[0][2]=w
  }
  if(throughWalks.length)objects.throughWalks=throughWalks
  if(cornerBars.length)objects.cornerBars=(objects.cornerBars??[]).concat(cornerBars)
  // A paired drop and continuous concrete return establish a crossing,
  // even when the original footway layer has no separate point there.
  // Retain newer markings, signals and any previously mapped position.
  if(objects.p)for(const [x,z,pair] of ramps){
    if(!objects.p.some(p=>p[0]===2&&Math.hypot(x-p[1],z-p[2])<40)){
      objects.p.push([2,x,z,0,'unmarked'])
      if(pair)(objects.pairedRamps??=[]).push(pair)
    }
  }
  return true
}

// The minimap operates independently of the 3D sheets. Accept the
// corrected group only when every original line and class matches.
export function fitGuideRuns({roads,roadNames},surveys){
  for(const {guide} of Object.values(surveys)){
    if(!guide||!guide.every(([slot,code,name,path,,kind=7])=>{
      const r=roads?.[slot]
      return r?.[0]===kind&&r[2]===code&&r[3]===0&&roadNames?.[code]===name&&
        r[1].length===path.length&&path.every((n,k)=>n===r[1][k])
    }))continue
    for(const [slot,,,,p] of guide)roads[slot][1]=p.slice()
  }
}
