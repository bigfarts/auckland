// 2017 outline over Victoria Street West, the cycleway and the new
// station ramp. See scripts/auckland/te-waihorotiu.md.
import {structureStamp} from './architecture-plan-stamp.js'
import {passageStamp} from './architecture-passage-stamp.js'

export const victoriaPlans={'1_-1':[[3972700,621440314]]}
export const victoriaRanges={'1_-1':[60697,84675,[22869,73,618270144,null]]}

export function openVictoria(objects){
  const [[id,stamp]]=victoriaPlans['1_-1']
  const k=objects.b.findIndex(q=>q[0]===id)
  if(k<0||!objects.r||!objects.d)return
  const r=objects.b[k]
  if(structureStamp(r)!==stamp)return
  // The optional appendage packet includes one small elevated object
  // over the road. Accept only these two archived representations.
  const tail=JSON.stringify(r.slice(3))
  if(tail!=='[32,50,0,1,1,1]'&&tail!=='[32,50,0,1,1,1,"",[],[],null,[85,415,3215,9,7,12]]')return
  if(passageStamp(objects,[r],[],[52975404,4099902765])!==894593668)return
  objects.b.splice(k,1)
}
