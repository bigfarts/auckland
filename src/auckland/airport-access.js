import {greenPath} from './airport-plan.js'

// Endpoints extend the street survey to the public entrance aprons.
// Pass on the pavement side of the two narrow domestic service blocks.
export const transferRoute=[
  [-18.64,124.42],[-1.27,99.46],
  ...greenPath.slice(0,-5),[394.31,343.63],[398.92,352.97],[399,391.9],
  [346,393],[346,448.41],[352.47,448.43],[354,450.19],[354,455.61]
]

// Stop at the kerb on both sides of each zebra. A pavement stripe
// across a surveyed road would raise the terrain under the crossing.
export const greenSegments=[
  [...transferRoute.slice(0,10),[263.37,121.64]],
  [[264.144,126.88],...transferRoute.slice(11,19),[274,239.93]],
  [[274.59,248.11],...transferRoute.slice(20,32),[346,406.37]],
  [[346,412.19],[346,414.662]],
  [[346,420.437],[346,424.36]],
  [[346,430.17],[346,433.91]],
  [[346,439.67],[346,443.17]],
  transferRoute.slice(32)
]


// Door aprons. The heights at the outer edges follow the measured
// pavements. Flaring both sides leaves space to approach with a trolley.
const internationalToes={4:5.659,5:5.667,6:5.726,7:5.459,8:5.604,9:5.738,11:5.849}
const domesticToes={1:5.684,2:5.509,3:5.677,4:5.705,5:5.705}
export function apronHeight(bay,d){
  const toe=(bay.name==='Domestic'?domesticToes:internationalToes)[bay.door]
  const t=Math.min(1,Math.max(0,(d+5.021)/4.779))
  return toe+(bay.level-toe)*t
}
export const apronHalf=d=>3.463-.413*Math.min(0,d+.242)

// Cross-sections in the surface model show a level pedestrian span,
// followed by a descent on the bus island and then a sheltered walk.
// The short return inside the public car park is an approximation.
export const bridgeU=454.86,bridgeLevel=11.081,bridgeHalf=1.968
export const flights=[
  {toe:389.789,top:400.437,grade:5.527,n:32},
  {toe:435.703,top:425.055,grade:5.432,n:32}
]
export function stairLevel(flight,index){
  return flight.grade+(bridgeLevel-flight.grade)*index/flight.n
}
export function linkFloor(u,v,prior){
  if(Math.abs(u-bridgeU)>bridgeHalf-.212||v<flights[0].toe||v>flights[1].toe)return null
  for(const f of flights){
    const t=(v-f.toe)/(f.top-f.toe)
    if(t>=0&&t<=1)return stairLevel(f,Math.ceil(t*f.n))
  }
  // Keep the vehicle lanes and transverse footpaths below the span
  // available when crossing them at grade.
  return prior==null||prior>bridgeLevel-1.21?bridgeLevel:null
}
