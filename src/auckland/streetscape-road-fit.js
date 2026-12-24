import survey from './streetscape-road-fit-data.js'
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
  for(let i=0;i<rows.length;i++){
    const [,,width,path]=roads[i]
    rows[i][2]=width
    if(path)rows[i][7]=path.slice()
  }
  return true
}
