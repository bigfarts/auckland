import data from './streetscape-shoulder-kerbs.js'
import {laneStamp} from './architecture-plan-stamp.js'

// Keep the archived two-way graph unchanged. Apply the width and every
// 2 cm kerb splice together, only against the exact measured source.
export function fitShoulders(objects,i,j){
  const entry=data[i+'_'+j]
  if(!entry)return false
  const [id,stamp,width,edits]=entry
  const rows=objects.r.filter(r=>r[0]===id)
  if(rows.length!==1)return false
  const r=rows[0]
  if(r[1]!==4||r[3]!==2||r[5]>60||(r[4]&896)!==896||r[4]&4096)return false
  if(laneStamp([id,r[1],r[2],r[3],r[4]&255,r[5],r[6],r[7]])!==stamp)return false
  for(const [a,b,length,expected] of edits){
    const p=objects.c[a]?.[b]
    if(p?.length!==length)return false
    let code=0
    for(const value of p)code=Math.imul(code^value,16777619)
    if((code>>>0)!==expected)return false
  }
  for(const [a,b,,,changes] of edits){
    const p=objects.c[a][b]
    for(const [start,count,vertices] of changes)p.splice(2*start,2*count,...vertices)
  }
  r[2]=width
  return true
}
