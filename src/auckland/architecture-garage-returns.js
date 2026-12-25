// Occupied wall plans and measured roof pitches beside public paths.
// LINZ Auckland 2024. See scripts/auckland/garage-returns.md.
import {laneStamp} from './architecture-plan-stamp.js'
import {pitchStamp} from './architecture-hips.js'
import {rememberFinish} from './architecture-placement.js'

export const garageReturns={
  '-1_-4':[140938,185400,{
    id:3835675,before:2885959601,
    street:[334670306,3403622599],path:[1230745142,839493133],
    walls:[11758,11971,11808,11976,11804,12009,11755,12004],
    base:180,eaves:24,crest:29,profile:[25,29,5,-5,58,16],projection:.676,
    span:[30035,34,3179162560],lid:13224906,palette:[10988967,866,10]
  }]
}

const byID=new Map()
const contour=(q,colour,palette)=>[q.id,q.walls.slice(),q.base,q.eaves,q.crest,
  colour,9,1,2,palette,[],[],q.profile.slice()]
export const garageReturnRanges={}
for(const [page,[n,size,...plans]] of Object.entries(garageReturns)){
  const rows=garageReturnRanges[page]=[n,size]
  for(const q of plans){
    const r=contour(q,q.lid,q.palette)
    rows.push([...q.span,r])
    byID.set(q.id,{stamp:pitchStamp(r),projection:q.projection})
  }
}

// Keep the measured projection around the occupied walls in both
// walking and distant meshes. A new ridge or opening takes precedence.
export function garageProjection(r){
  const q=byID.get(r[0])
  if(q&&r.length===13&&!r[10]?.length&&!r[11]?.length&&pitchStamp(r)===q.stamp)
    return q.projection
}

export function alignGarages(i,j,buildings,roads){
  const page=garageReturns[i+'_'+j]
  if(!page||!roads)return
  const active=([id,stamp])=>roads.some(r=>r[0]===id&&laneStamp(r)===stamp)
  for(let k=2;k<page.length;k++){
    const q=page[k],index=buildings.findIndex(r=>r[0]===q.id),r=buildings[index]
    if(r?.length!==9||pitchStamp(r)!==q.before||!active(q.street)||!active(q.path))continue
    const next=contour(q,r[5],'')
    rememberFinish(i,j,next,r)
    buildings[index]=next
  }
}
