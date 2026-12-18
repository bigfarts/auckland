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

// The western walking chord is in the street survey (13.835,19.207
// to 15.219,63.087). The central crossing towards car rentals is
// approximated from the public Transport Hub pedestrian map.
export const hubCrossings=[
  {u:15.219,v:63.087,slope:.03154},
  {u:103.486,v:63.47,slope:0}
]
export const crossingU=(site,v)=>site.u+(v-site.v)*site.slope

// Heights of the outer paved edge in millimetres above NZVD 5 m.
// Four samples per bay, from the same ground grid as the public paths.
const internationalToes=[
  457,477,507,532,588,610,617,568,507,455,642,724,741,691,664,663,624,
  650,601,624,592,572,692,612,541,492,421,427,401,412,439,481,478,
  479,598,678,605,607,558,550,616,673,780,827,871,937,1079,1000,935,
  913,852,809,740,663,663,579,553
]
const domesticToes=[
  615,584,620,653,658,680,672,675,654,625,617,657,600,545,538,523,507,
  507,508,519,445,432,342,433,519,584,605,669,726,728,738,788,770,
  755,750,737,757,783,764,765,720,700,742,718,704,777,874,743,733,
  731,746,695,810,752,743,808,750,726,715,664,722,685,728,726,754,773,
  812,887,833
]
const clamp=t=>Math.min(1,Math.max(0,t))
export function apronWidth(bay,t){
  return bay.name==='Domestic'?5.325-2.672*clamp((bay.u+t-442)/21):6.781
}
export function apronHeight(bay,d,t=bay.length*.5){
  const grades=bay.name==='Domestic'?domesticToes:internationalToes
  const x=4*clamp(t/bay.length)
  const k=Math.min(3,Math.floor(x)),i=bay.i*4+k
  const toe=5.021+(grades[i]+(x-k)*(grades[i+1]-grades[i]))*.001
  const f=clamp((-d-.242)/(apronWidth(bay,t)-.242))
  return bay.level+(toe-bay.level)*f
}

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
