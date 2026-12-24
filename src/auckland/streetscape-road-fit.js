import survey from './streetscape-road-fit-data.js'
import turns from './streetscape-turn-data.js'
import {laneStamp} from './architecture-plan-stamp.js'

// A measured lane and its two kerbs are one edit. Several lanes can
// share a ring. Verify every source first, then splice from high index
// to low. The packed sheet and all other surveys retain their identities.
export function fitLocalRoads(objects,i,j,plan=survey[i+'_'+j]){
  if(!plan)return false
  const [roads,rings]=plan
  const rows=[]
  for(const [id,expected] of roads){
    const matches=objects.r.filter(r=>r[0]===id)
    if(matches.length!==1)return false
    const r=matches[0]
    if((r[1]!==6&&r[1]!==7)||r[3]!==2||r[5]>60||laneStamp(r)!==expected)return false
    rows.push(r)
  }
  if(!applyKerbs(objects,rings))return false
  for(let i=0;i<rows.length;i++){
    const [,,width,path]=roads[i]
    rows[i][2]=width
    if(path)rows[i][7]=path.slice()
  }
  return true
}

function applyKerbs(objects,rings){
  for(const [a,b,n,expected] of rings){
    const p=objects.c[a]?.[b]
    if(p?.length!==n)return false
    let code=0
    for(const v of p)code=Math.imul(code^v,16777619)
    if((code>>>0)!==expected)return false
  }
  for(const [a,b,,,changes] of rings){
    const p=objects.c[a][b]
    for(const [start,count,vertices] of changes)p.splice(2*start,2*count,...vertices)
  }
  return true
}

// Turning circles and nearby mapped walks are fitted together. Keep
// vehicle routes, shared nodes and class/width metadata unchanged.
export function fitTurnKerbs(objects,i,j,plan=turns[i+'_'+j]){
  if(!plan)return false
  const [roads,rings,markers,centres]=plan
  for(const [x,z] of markers){
    if(!objects.p?.some(p=>p[0]===8&&p[1]===x&&p[2]===z))return false
  }
  const walks=[]
  for(const [id,expected,changes] of roads){
    const matches=objects.r.filter(r=>r[0]===id)
    if(matches.length!==1||laneStamp(matches[0])!==expected)return false
    if(changes){
      if(matches[0][1]!==12)return false
      walks.push([matches[0][7],changes])
    }
  }
  if(!applyKerbs(objects,rings))return false
  for(const [path,edits] of walks){
    for(const [start,count,points] of edits)path.splice(2*start,2*count,...points)
  }
  if(centres.length)objects.pavedCentres=centres
  return true
}
