// An upper contour can follow an overhead return across a lower roof.
// Check the exact plan, datum and ordered tiers before removing anything.
// Skyline copies have a different swatch or a facade where the name was.
import {overheadPlans} from './architecture-overhead-data.js'

export function tierStamp(r){
  const code=JSON.stringify([r[1],r[2],r[3],r[4],r[6],r[7],r[8],r[10],r[11]||[]])
  let h=2166136261
  for(let i=0;i<code.length;i++)h=Math.imul(h^code.charCodeAt(i),16777619)
  return h>>>0
}

export function applyOverhead(i,j,rows,partial){
  const page=overheadPlans[i+'_'+j]
  if(!page)return
  for(const [id,digest,mask,facade] of page){
    const r=rows.find(row=>row[0]===id)
    if(!r?.[10]?.length||r[12]?.length||r[14]?.length||tierStamp(r)!==digest)continue
    r[10]=r[10].filter((_,index)=>!(mask&(1<<index)))
    // A low house can re-enter the residential model when the oversized
    // return disappears. Preserve its original title on the street sheet.
    if(partial&&facade)r[9]=facade
  }
}
