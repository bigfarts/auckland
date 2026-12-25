// The complete post-replacement inventory is checked before retirement.
// Reject new titles, split levels, changed pitch and later nearby work.
import {vicinityStamp} from './architecture-passage-stamp.js'
import {pitchStamp} from './architecture-hips.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {retiredInferences} from './architecture-inferred-data.js'

export function retireInference(i,j,objects,hasRoof){
  const entry=retiredInferences[i+'_'+j]
  if(!entry||!objects.d||!objects.r)return
  const [id,plan,full,bare,tone,context]=entry
  const rows=objects.b.filter(r=>r[0]===id)
  const r=rows[0]
  if(rows.length!==1||id>=-1e11||r[5]!==tone||r[9]||r[10]?.length||r[11]?.length||
     r.length>14||structureStamp(r)!==plan||pitchStamp(r)!==(hasRoof?full:bare))return
  if(vicinityStamp(objects,rows,3)!==context)return
  objects.b.splice(objects.b.indexOf(r),1)
  // Only a successful retirement releases the area to a fitted canopy.
  objects.retiredInference=id
}
