// Flat domestic garages beside a shared street or court can fall below
// the minimum roof-height test because the land rises behind them.
// Use the surveyed road-side apron as datum, retaining the outline.
import {alignGarages} from './architecture-garage-returns.js'
import {garagePlans} from './architecture-garage-row-data.js'
import {structureStamp,laneStamp} from './architecture-plan-stamp.js'

const rows=new WeakMap()

export function applyGarageRows(i,j,buildings,roads){
  alignGarages(i,j,buildings,roads)
  const page=garagePlans[i+'_'+j]
  if(!page)return
  for(const [id,stamp,old,way,lane,face,count,base,height,tone,body,leaf,drive] of page){
    const r=buildings.find(q=>q[0]===id)
    if(!r||r.length!==9||structureStamp(r)!==stamp||old.some((n,k)=>r[k+3]!==n))continue
    // Compare the copy in the owning sheet. A neighbouring sheet can
    // contain a different clipped interval from the same mapped road.
    if(!roads?.some(a=>a[0]===way&&laneStamp(a)===lane))continue
    r[2]=base
    r[3]=r[4]=height
    r[5]=tone
    r[6]=9
    r[8]=0
    rows.set(r,{face,count,way,body,leaf,drive})
  }
}

export function garageRow(r){
  return rows.get(r)
}
