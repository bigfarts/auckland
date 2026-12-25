// A contour traced through one shared grid centre can join two houses
// across a driveway. Bind each new set to the whole original survey and
// its immediate surroundings. Leave the original street slot in place.
import {pitchStamp} from './architecture-hips.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {vicinityStamp} from './architecture-passage-stamp.js'
import {inferredGroups} from './architecture-inferred-groups-data.js'
import {installAdditions} from './architecture-renewed.js'

export function resolveInferred(i,j,objects,hasRoof){
  const page=inferredGroups[i+'_'+j]
  if(!objects.r||!objects.d)return
  if(!page)return installAdditions(i,j,objects)
  const plans=objects.b
  // Validate against the original inventory, including other candidate
  // groups on the sheet. Never hand a mutable survey row to the renderer.
  const updates=[]
  for(let k=2;k<page.length;k++){
    const [,,,first,more,[shape,full,bare,colour,context],swatches]=page[k]
    const id=first[0],rows=plans.filter(q=>q[0]===id)
    if(rows.length!==1||id>=-1e11||more.some(q=>plans.some(v=>v[0]===q[0])))continue
    const r=rows[0]
    if(r[5]!==colour||r[9]||r[10]?.length||r[11]?.length||r[13]?.length||r.length>13||
        structureStamp(r)!==shape||pitchStamp(r)!==(hasRoof?full:bare))continue
    const group=[first,...more]
    if(vicinityStamp(objects,[r,...group],3)!==context)continue
    const near=group.map((q,n)=>{
      const copy=q.slice(0,9)
      copy[1]=q[1].slice()
      copy[5]=swatches[n]
      if(q[12])copy.push('',[],[],q[12].slice())
      return copy
    })
    updates.push([plans.indexOf(r),near])
  }
  // Both corrections use the same pre-edit surroundings. Append new
  // sites before the sibling rows without disturbing the original slots.
  installAdditions(i,j,objects,updates)
  for(const [slot,group] of updates){
    plans[slot]=group[0]
    for(let n=1;n<group.length;n++)plans.push(group[n])
  }
}
