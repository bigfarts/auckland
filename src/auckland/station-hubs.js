import {interchange,curvedRamp} from './station-transfer.js'
import {flights,steelDeck} from './station-crossings.js'

const open={a:true,b:true,l:true,r:true}
const onGrade={rails:0}
const outside={rails:0,exit:1}
const steel={glass:false}
export const papaTop=25.453
export const westTop=22.247

function papakura(connect){
  const site=interchange(connect,'Papakura')
  const {walk,floor,end}=site
  const h=papaTop
  // A single broad crossing with two long ramps. The northern end of
  // one ramp passes close to the shop frontage beside platform three.
  const street=24.798
  curvedRamp(walk,[[-102.529,21.379,19.813],[-52.083,23.338,23.29],[-20.862,24.527,h]],
    2.133,(i)=>({glass:false,exit:i===0?0:undefined}))
  walk([-102.471,21.372,19.804],[-103.806,21.36,19.842],2.106,outside)
  walk([-103.817,21.376,19.817],[-103.811,19.115,19.78],2.148,onGrade)
  walk([-103.816,19.106,19.787],end(-99.442,-3.333,1),2.141,onGrade)
  floor(-20.918,-17.633,22.875,26.209,h,open)
  const crossing={panel:true,noPiers:true}
  walk([-19.216,22.948,h],[-19.087,1.679,h],3.064,crossing)
  floor(-20.762,-17.421,-1.654,1.751,h,open)
  flights(site,end(-34.864,.075),[-20.711,.059,h],2.772,2)
  walk([-19.122,-1.572,h],[-19.774,-27.497,h],3.088,crossing)
  floor(-21.432,-18.141,-30.688,-27.407,h,{a:true,b:true,l:true})
  flights(site,[-21.36,-29.064,h],[-38.891,-29.193,18.532],2.691,3,{exit:1})
  walk([-19.858,-30.627,h],[-20.19,-46.694,street],2.775,steel)
  floor(-21.789,-18.771,-49.834,-46.608,street,{l:true,r:true,b:true})
  flights(site,[-18.843,-48.298,street],[-9.156,-48.114,20.076],2.365,2,{exit:1})
  walk([-21.732,-48.297,street],[-90.326,-48.533,20.159],2.478,{...steel,exit:1})

  // Eastern stair serves the station entrance and the bus layover.
  flights(site,[-17.697,24.567,h],[-4.578,30.699,20.206],2.345,2,{exit:1})
  walk([-4.643,30.721,20.201],[-2.863,31.755,20.293],2.34,outside)
  walk([-2.9,31.73,20.294],[-5.763,36.217,20.319],2.607,outside)
  // Platforms 3 and 4 follow one another along the concourse behind
  // the terminal road. Tie their offset centre lines beneath the roof.
  walk(end(98.213,-2.141,1),end(-55.108,-.459,2),3.21,onGrade)
  walk(end(28.317,-1.67,1),[28.45,25.12,20.078],3.013,onGrade)
  walk([28.451,25.12,20.078],[28.178,28.898,20.391],3.741,onGrade)
  walk([28.178,28.866,20.391],[28.199,34.641,20.391],4.213,onGrade)
  walk([28.199,34.601,20.391],[28.238,39.063,20.315],3.862,outside)
  walk(end(72.807,-1.213,1),[76.876,25.214,20.029],3.426,outside)
  walk(end(-22.493,1.314,2),[137.666,24.336,20.112],2.251,outside)
}

function henderson(connect){
  const site=interchange(connect,'Henderson')
  const {walk,steps,floor,end,escalators}=site
  const h=westTop
  // The bridge is at an angle to the Western Line. The civic wing
  // begins beyond the northern track, leaving a covered passage through.
  floor(-115.029,-110.867,-3.706,2.229,h,open)
  walk([-112.001,2.098,h],[-97.068,29.097,h],5.628)
  walk([-114.332,-3.57,h],[-119.338,-12.811,h],5.557)
  walk([-119.338,-12.811,h],[-120.468,-14.922,h],5.557,{rails:1})
  floor(-123.632,-117.737,-19.056,-13.706,h,open)
  walk([-120.596,-18.841,h],[-123.799,-23.342,h],4.995)
  // Stairs behind the lift return on themselves above Railside Avenue.
  steps([-123.798,-23.286,h],[-124.904,-25.836,20.661],1.851)
  floor(-128.422,-123.654,-27.794,-25.766,20.661,{b:true})
  steps([-127.346,-25.821,20.661],[-127.281,-19.805,17.619],1.973)
  floor(-128.329,-124.227,-19.857,-17.728,17.619,{a:true})
  steps([-125.229,-19.803,17.619],[-125.206,-26.274,14.511],1.882)
  walk([-125.212,-26.272,14.514],[-124.477,-31.331,14.474],1.879,outside)
  // Twin escalators at the roadside entrance and on the platform.
  walk([-117.805,-15.655,h],[-111.187,-15.514,h],3.729)
  escalators([-111.197,-15.509,h],[-96.766,-17.286,14.613],3.654,{exit:1})
  walk([-110.912,-.846,h],[-107.842,-.804,h],3.373)
  escalators([-107.876,-.789,h],end(-94.223,-.752),3.363)
  walk([-114.933,.365,h],[-118.123,.371,h],1.965)
  steps([-118.095,.374,h],[-123.693,.381,19.358],1.824)
  floor(-125.899,-123.631,-.689,3.447,19.358,{r:true})
  steps([-123.678,2.412,19.358],end(-117.902,2.349),1.821)
  // A lower landing framed by the civic buildings meets The Corban
  // end of the sheltered arcade without snapping the player to ground.
  flights(site,[-97.08,29.024,h],[-87.128,47.949,14.962],3.543,3,{exit:1})
  walk([-87.128,47.951,14.963],[-86.432,58.132,14.891],3.389,outside)
  // New emergency evacuation structure at the opposite end. The stairs
  // are paired on the berm and meet at the half-height return.
  const top=22.761
  const middle=19.133
  flights(site,end(122.56,-1.619,1),[135.416,-1.587,top],2.139,2)
  floor(135.339,138.217,-2.922,-.276,top,{a:true,l:true})
  steelDeck(site,[136.803,-2.834,top],[136.917,-13.263,top],2.531)
  floor(135.412,138.268,-15.646,-13.168,top,{b:true,l:true})
  steps([135.491,-14.438,top],[125.517,-14.267,middle],1.678,steel)
  floor(123.371,125.574,-15.206,-11.544,middle,{r:true})
  steps([125.543,-12.478,middle],[136.386,-12.602,15.407],1.682,{...steel,exit:1})
  walk([136.376,-12.601,15.408],[138.014,-12.584,15.431],1.71,outside)
  walk([138.014,-12.584,15.432],[136.583,-17.628,15.399],1.985,outside)
}

export function hubAccess(connect){
  papakura(connect)
  henderson(connect)
}
