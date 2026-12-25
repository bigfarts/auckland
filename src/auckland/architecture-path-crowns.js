// Some inferred houses were high canopy returns over actual paths.
// Each observation binds one original roof and its measured crown.
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'
import {vicinityStamp} from './architecture-passage-stamp.js'
import {shapeHash} from './architecture-clearance.js'
import {pathCrownPlans,pathCrownRanges} from './architecture-path-crown-data.js'

export function restorePathCrowns(key,rows,objects){
  const page=pathCrownPlans[key]
  if(!page||objects&&(!objects.d||!objects.r))return
  const removed=[]
  for(const [id,stamp,original,planes,way,route,context] of page){
    const r=rows.find(q=>q[0]===id)
    if(!r||id>=-1e11||r[6]!==1||structureStamp(r)!==stamp||
       !original.every((v,k)=>r[k+3]===v)||r[9]||r[10]?.length||r[11]?.length||r.length>13)continue
    // Some consumers decode just the sheet, without the separate
    // planes. If planes are supplied they must match the review.
    if(r[12]&&JSON.stringify(r[12])!==JSON.stringify(planes))continue
    if(objects&&(!objects.r.some(q=>q[0]===way&&laneStamp(q)===route)||
       vicinityStamp(objects,[r],3)!==context))continue
    removed.push(id)
  }
  // Check the whole page before changing a neighbour's context.
  if(objects)objects.pathCrowns=removed
  for(const id of removed)rows.splice(rows.findIndex(r=>r[0]===id),1)
}

// Verify the original mesh before using its fallback canopy. If the
// new data already includes the tree, the packed root wins as usual.
export function pathCrownSpan(i,j,id,count,view){
  const key=i+'_'+j,page=pathCrownRanges[key]
  const offset=16+count*14
  if(!page||offset+8>view.byteLength||view.getUint32(offset,true)!==page[0]||
     view.getUint32(offset+4,true)!==page[1])return false
  const index=pathCrownPlans[key].findIndex(q=>q[0]===id)
  if(index<0||view.byteLength<offset+8+page[0]*16+page[1])return false
  const [first,n,digest]=page[index+2]
  const p=new Uint8Array(view.buffer,view.byteOffset+offset+8,page[0]*6)
  return shapeHash(p,page[0],first,n)===digest
}
