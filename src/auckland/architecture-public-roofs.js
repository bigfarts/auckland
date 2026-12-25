// Dense foliage over small public buildings spoils both tails of a
// surface-height sample. Keep the independently surveyed planes with the
// walls they fit. See scripts/auckland/public-roofs.md for the controls.
import {facetTag} from './architecture-facet-planes.js'

const fire=[3675177,[4175,10610,4168,10700,4093,10694,4100,10604],
  2862,42,80,0x8999a8,1,1,2,'',[],[],
  [facetTag,3818,2,9969,783,-6411,-9969,-783,82771,3]]
const shed=[3969248,[572,2903,568,3100,542,3099,542,3133,490,3132,491,3098,471,3098,475,2901],
  330,58,66,0x737e8a,1,2,3,'',[],[],
  [facetTag,748,2,-249,4,7428,616,-27993,565997,3],
  [5,547,2974,11,11,0,546,3003,12,12,0,545,3031,11,11,0]]

// A prior skyline uses the old hip or gable as a single packed range.
// The fresh worker and street batches share the same replacement records.
export const publicRoofSpans={
  '-19_11':[6185,8337,[3100,54,998841793,fire]],
  '-1_2':[267558,351090,[210345,116,2665151208,shed]],
}
const originals={
  3675177:[3675177,[4160,10613,4155,10706,4077,10701,4083,10609],2862,74,110,9085355,1,2,2],
  3969248:[3969248,[595,2884,590,3111,555,3111,555,3127,501,3126,501,3089,478,3088,483,2882],
    330,59,97,8818322,1,2,2],
}

export function applyPublicRoofs(i,j,buildings){
  const page=publicRoofSpans[i+'_'+j]
  if(!page)return
  for(let k=2;k<page.length;k++){
    const replacement=page[k][3],id=replacement[0]
    const r=buildings.find(q=>q[0]===id)
    if(!r||(r[9]&&typeof r[9]!=='string')||r.slice(10).some(q=>Array.isArray(q)?q.length:q!=null)||
       JSON.stringify(r.slice(0,9))!==JSON.stringify(originals[id]))continue
    for(let n=1;n<replacement.length;n++){
      const value=replacement[n]
      if(n===9)r[n]??=''
      else r[n]=Array.isArray(value)?value.slice():value
    }
  }
}

// The workshop has two levels exposed on the playing field side, but
// only the upper storey at the top of the slope. The records also guard the
// site-specific wall openings, upper stair and water tank.
const same=(a,b)=>a?.length===b.length&&b.every((value,i)=>value===a[i])
function matches(r,plan){
  return r[2]===plan[2]&&same(r[1],plan[1])&&same(r[12],plan[12])
}
export function publicRoofPlan(r){
  if(r[0]===fire[0]&&matches(r,fire))return {fireTank:true}
  if(r[0]===shed[0]&&matches(r,shed))
    return {hub:true,rows:2,material:'siding',body:0xdbb339,trim:0x3a4b52}
}
