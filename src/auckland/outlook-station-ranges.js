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
  ]],
  // Ōtāhuhu.
  '6_8':[150560,199872,[
    [4110419,133523,92,1593544317],
    [-977084894,147332,71,1456476150]
  ]],
  // Henderson.
  '-9_2':[189628,250578,[
    [3674453,66625,216,858251603]
  ]],
  // Middlemore.
  '6_9':[97875,129399,[
    [-170274870675,95532,127,2961352469]
  ]],
  // Papakura.
  '14_19':[190165,249315,[
    [4202462,12333,54,4138246335],
    [4203495,60180,109,3450920248]
  ]],
  // The Strand.
  '2_-1':[127601,168699,[
    [3920527,32618,97,1617715514],
    [3920529,32715,164,1852699064],
    [3920535,33008,187,303432115]
  ]],
  // Swanson.
  '-13_0':[84373,111405,[
    [3718497,58640,146,1701187087]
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
