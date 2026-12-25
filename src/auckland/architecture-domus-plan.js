// 4–8 Rose Road. The OSM way locates the building and names it.
// The rear notch and returns are visible in the later 2024 survey.
// See scripts/auckland/domus.md for measurements and references.
import {inventory,originalStamp} from './architecture-renewed.js'
import {laneStamp} from './architecture-plan-stamp.js'

export const domusID=-948842806
// Upper bays measured from the eastern corner along Rose Road. The
// louvred stair interrupts the eight visible groups of sliding panes.
export const domusStreet=[0,3.77,7.966,12.159,16.34,20.541,23.12,27.34,31.589,35.96]
export const domusPost=.185,domusLouvre=5
export const domusAxes=[-251,181.81,-4.12*Math.PI/180]
const [x,z,a]=domusAxes,c=Math.cos(a),s=Math.sin(a)
export const domusPoint=(u,v)=>[x+u*c-v*s,z+u*s+v*c]

// Clockwise, starting on the western boundary and returning along
// Rose Road. Two wings at the rear stop short of the angled Z site.
export const domusSides=[[0,14.38],[5.45,14.38],[5.45,24.98],[2.22,25.94],
  [3.61,30.68],[16.91,26.79],[16.91,20.34],[19.04,20.34],[19.04,26.16],
  [30.96,22.62],[30.96,13.63],[36.49,13.63],[36.49,2.06]]
// The glazed front sits behind the upper precast frame. Keep the
// entrance recess and the open part of the parking ramp walkable.
export const domusGround=[[0,.4],...domusSides,[36.49,.4],[36.06,.4],
  [36.06,5.81],[30.46,5.81],[30.46,.4],[17.77,.4],[17.77,1.43],[13.01,1.43],[13.01,.4]]
export const domusDeck=[[0,0],...domusSides,[35.96,2.06],[35.96,0]]
export const domusUpper=[[3.73,3.03],[3.73,11.81],[8.06,11.81],[8.06,25.57],
  [15.82,23.36],[15.82,18.77],[20.12,18.77],[20.12,24.94],[30.24,21.99],
  [30.24,12.91],[34.06,12.91],[34.06,3.03]]
export const domusFormer=[[3977199,1569197811],[3977201,3882830766],[3977203,3447607732]]
const roads=[[4343238,1896449651],[1121144292,3400919551],[1214700505,1886344137]]
const ring=path=>path.flatMap(([u,v])=>{
  const [x,z]=domusPoint(u,v)
  return [Math.round((x+1200)*10),Math.round(z*10)]
})
const row=[domusID,ring(domusGround),555,159,159,0xbcbab7,3,6,0,'Domus',
  [[159,ring(domusDeck)],[189,ring(domusUpper)],[205,ring([[13.53,11.07],[13.53,18.85],
    [22.62,18.85],[22.62,11.07]])]],[]]
const key=JSON.stringify(row)
export const domusPlan=r=>r[0]===domusID&&JSON.stringify(r)===key

export function registerDomus({b,r}){
  if(!r||inventory(b)!==894695299)return
  if(roads.some(([id,d])=>!r.some(q=>q[0]===id&&laneStamp(q)===d)))return
  const slots=domusFormer.map(([id,d])=>b.findIndex(q=>q[0]===id&&originalStamp(q)===d))
  if(slots.some(k=>k<0))return
  for(const k of slots.sort((a,b)=>b-a))b.splice(k,1)
  b.splice(slots.at(-1),0,JSON.parse(key))
}

export const domusSpans=[265315,348513,[17954,50,3351417007,row],
  [18004,58,1943603045,null],[18062,82,167191451,null]]
