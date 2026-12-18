// A selective correction for AKV2 pages predating the current geometry.
// New pages leave these structures out at source. Never apply a historic
// position to a page of a different size or a different vertex sequence.
import {sites} from './architecture-clearance-sites.js'

// Only drop a stored block when all three coordinates of every packed
// position match. Colour, lighting and material edits can evolve separately.
export function shapeHash(p,n,first,count){
  let h=2166136261
  for(let axis=0;axis<6;axis++){
    const begin=axis*n+first
    for(let k=begin;k<begin+count;k++)h=Math.imul(h^p[k],16777619)
  }
  return h>>>0
}

export function obsoleteShapes(i,j,p,n,size,rows){
  const page=sites[i+'_'+j]
  if(page?.[0]!==n||page[1]!==size)return rows
  let merged=rows
  for(let k=2;k<page.length;k+=3){
    const first=page[k],count=page[k+1]
    if(first+count>n||shapeHash(p,n,first,count)!==page[k+2])continue
    if(merged===rows)merged=rows?rows.slice():[]
    merged.push({first,end:first+count})
  }
  if(rows&&merged!==rows)merged.sort((a,b)=>a.first-b.first)
  return merged
}
