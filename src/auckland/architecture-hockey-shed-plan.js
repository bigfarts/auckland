// South service gable at the National Hockey Centre, see hockey-shed.md.
// Retain the former source and its independent packed colour.
import {laneStamp} from './architecture-plan-stamp.js'
import {countedPlan} from './architecture-counted-floors.js'
import {hockeyAxis,hockeyPoint} from './architecture-hockey-centre-plan.js'

export const hockeyShedID=3788162
const site={
  source:[hockeyShedID,[11453,9313,11510,9303,11514,9327,11457,9337],324,31,41,13093578,9,1,3],
  outline:[11489,9207,11506,9316,11428,9328,11411,9219],kind:9,levels:1,wall:32,peak:42,
  span:[8772,30,4000558339,11843511]
}
export const hockeyShedPages={'-4_-11':{size:[119791,155559],sites:[site]}}
export const shedAxis=[...hockeyPoint(71.82,-47.773),hockeyAxis[2]-.004697]
const rows=[site.source[5],site.span[3]].map(tone=>JSON.stringify(countedPlan(site,tone)))
export const isHockeyShed=r=>r?.[0]===hockeyShedID&&rows.includes(JSON.stringify(r))

// Also qualify the adjacent yard and light against both access roads
// and the path turning past the base of the pole.
const lanes=[[999818143,2256526180],[999818145,1982852894],[1228324234,2076351788]]
export function shedCourt(s){
  if(s?.i!==-4||s.j!==-11||!s.r||!isHockeyShed(s.b?.find(r=>r[0]===hockeyShedID)))return false
  return lanes.every(([id,digest])=>{
    const path=s.r.find(r=>r[0]===id)
    return path&&laneStamp(path)===digest
  })
}
