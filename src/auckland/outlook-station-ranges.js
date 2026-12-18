// A few AKV2 pages pre-date the station-specific roof exclusions.
// Apply a range only if the page version, every packed coordinate and
// the live exclusion all match. Repacked pages fall through untouched.
import {shapeHash} from './architecture-clearance.js'
import {stationRoof} from './station-plans.js'

const formerHalls={
  // FID, first vertex, vertex count, checksum of all XYZ bytes.
  '7_3':[99684,131862,[
    [3926629,1133,190,2778886658],
    [-171262590671,96943,22,1389211630],
    [-171262757150,97435,43,3180645377]
  ]]
}

export function stationRanges(i,j,p,n,len,rows){
  const page=formerHalls[i+'_'+j]
  if(!page||page[0]!==n||page[1]!==len)return rows
  let next=rows
  for(const [id,first,count,crc] of page[2]){
    if(!stationRoof(id)||shapeHash(p,n,first,count)!==crc)continue
    if(rows?.some(q=>q.first<first+count&&q.end>first))continue
    if(next===rows)next=rows?rows.slice():[]
    next.push({first,end:first+count})
  }
  if(rows&&next!==rows)next.sort((a,b)=>a.first-b.first)
  return next
}
