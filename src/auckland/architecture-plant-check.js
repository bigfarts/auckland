import {priorOccupancy} from './architecture-occupied-data.js'
import {plantChecks,packedPlant} from './architecture-plant-check-data.js'
import {plateStamp} from './architecture-plate-plan.js'
import {shapeHash} from './architecture-clearance.js'

// The wall, the upper levels and the ordered list of earlier fixtures
// must all be unchanged. Unlisted openings and covers keep their prior
// behaviour. An explicit zero means the deck is the measured surface.
export function checkedPlant(r){
  const row=plantChecks[r[0]]
  if(row&&plateStamp(priorOccupancy(r)??r)===row[0])return row
}

// An AKV2 page already contains each large cabinet. Match its five
// complete quads, and defer to any replacement occupying those vertices.
export function packedPlantChecks(i,j,p,n,len,rows,colour){
  const page=packedPlant[i+'_'+j]
  if(!page||page[0]!==n||page[1]!==len)return rows
  let kept=rows
  for(let k=2;k<page.length;k++){
    const [first,stamp,tone]=page[k],end=first+20
    if(first<0||end>n||shapeHash(p,n,first,20)!==stamp||
       kept?.some(q=>q.first<end&&q.end>first))continue
    if(tone){
      for(let v=first;v<end;v++){
        const c=v<first+16?0x838a89:tone
        colour[v*4]=c>>16;colour[v*4+1]=c>>8;colour[v*4+2]=c
      }
    }else{
      if(kept===rows)kept=rows?rows.slice():[]
      kept.push({first,end})
    }
  }
  if(kept!==rows)kept.sort((a,b)=>a.first-b.first)
  return kept
}
