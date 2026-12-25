import {plateSites} from './architecture-plate-data.js'

// The distant swatch may differ from the one on the street. Both must
// have exactly the same plan, datum, upper contours and registered plant.
export function plateStamp(r){
  const text=JSON.stringify([r[1],r[2],r[3],r[4],r[6],r[7],r[8],
    r[10]||[],r[11]||[],r[12]||[],r[13]||[],r[14]||[]])
  let h=2166136261
  for(let k=0;k<text.length;k++)h=Math.imul(h^text.charCodeAt(k),16777619)
  return h>>>0
}

export function plateSurvey(r){
  const record=plateSites[r[0]]
  return record&&plateStamp(r)===record[0]?record[1]:null
}

// Preserve the original plan for entrance registration, glazing and
// the overall height used by the facade palette. Only the roof-bearing
// walls end lower. All heights are decimetres above the original datum.
export function plateEnvelope(r){
  const plates=plateSurvey(r)
  if(!plates)return r
  const result=r.slice()
  if(r[10])result[10]=r[10].slice()
  for(const [tier,wall] of plates){
    if(tier)result[10][tier-1]=[wall,r[10][tier-1][1]]
    else result[3]=result[4]=wall
  }
  return result
}

// The archive builder uses the roof-bearing wall to infer floor count
// when no tagged levels exist. A count outside that rounding interval
// is separate evidence. Preserve it on a single measured deck when the
// supported pitch is still feasible for the original building.
export function plateRows(r,normal){
  const n=r[7]
  if(n===normal||n<2||r[6]===6||r[10]?.length||!plateSites[r[0]])return normal
  const nominal=r[6]===4||r[6]===5?35.2:30.06
  if(Math.abs(r[3]/nominal-n)<=.51)return normal
  const plates=plateSurvey(r)
  if(!plates||plates[0][0])return normal
  const pitch=plates[0][1]/(10*n)
  return pitch>=2.39&&pitch<4.7?n:normal
}
