// Street fronts in south-facing survey order. The two low roofs at
// 6–8 Vulcan Lane are separate in the elevation survey. The building
// outline drops the lower link but includes both 10 and 12 in one ring.
// Divide at the high party wall so neither gap is a false public alley.
import {within,nearSegment} from './world.js'

const division=[1493.657,-1032.411],rear=[1499.339,-1049.8]
export const vulcanRows=[
  {name:'west',base:5.544,shop:10.133,rim:18.814,roof:18.169,peak:19.165,
    ring:[[1476.4,-1038.9],[1482.4,-1037],[1487.6,-1053.9],[1481.6,-1055.7]]},
  {name:'tap',base:5.852,shop:10.719,rim:11.784,roof:11.431,peak:11.913,
    ring:[[1482.4,-1037],[1487.6,-1034.5],[1493.6,-1051.8],[1487.6,-1053.9]]},
  {name:'brook',base:6.211,shop:10.137,rim:20.398,roof:19.611,peak:20.918,
    ring:[[1487.6,-1034.5],division,rear,[1493.6,-1051.8]]},
  {name:'ferry',base:6.624,shop:10.613,rim:18.259,roof:17.449,peak:18.138,
    ring:[division,[1499.2,-1030.5],[1502.4,-1039.9],[1501.8,-1040.2],[1504.5,-1048],rear]}
]

export const vulcanVolumes=vulcanRows.map(({ring,base,rim},i)=>
  [i<2?3973336:3973350,[0,0,0],[[ring,base-.518,rim]]])

const lost=vulcanRows[1].ring.flat()
export function vulcanBlocked(x,z,r){
  if(within(lost,x,z))return true
  for(let i=0;i<lost.length;i+=2){
    const j=(i+2)%lost.length
    if(nearSegment(x,z,lost[i],lost[i+1],lost[j],lost[j+1])<r*r)return true
  }
  return false
}
