// One local section through each surveyed stand. U runs along the seats,
// V away from the field, and all heights are above the archived base.
// See scripts/auckland/grandstands.md for source dates and checks.
import {structureStamp} from './architecture-plan-stamp.js'

const blue=0x457ba1,race=0x386763

// Canopy stations [left, right, depth, level, extra depth at right].
// Room blocks [left, right, front, back, low, high, levels].
// Raked seating [left, right, front, back, start, end, foot, colour, optional bays].
export const standPlans=new Map([
  [3997405,{
    stamp:308309081,features:4294380090,sheet:[3,3],base:426,wall:45,
    origin:[4588,3750],along:[41.1,23.5],
    cover:[
      [0x9b9d9e,12,[4.9,100,-9.2,22.25,4.1],[3.35,100,.31,21.8,2.2]],
      [0xb0b2b2,12,[3.35,100,.31,23.23,2.2],[4.6,100,12.42,24.8,4.7],
        [12,93,16.5,24.1,2.8]],
      [0xc1bfbb,0,[19,84,16,21.17],[19,84,25.8,21.33,1.5]]
    ],
    rooms:[[4.5,84,-4.1,17.7,-1.2,4.1,1],[6.6,84,10.5,18.7,4.1,23.92,4],
      [19.6,83,18.7,25.6,-1,21.02,5],[8.5,18.6,16.4,25.8,-1.2,16.8,4],
      [21,42.4,-19.3,-4.1,-.9,3.38,1],
      [83.4,92.7,21,29.2,5.9,15.65,2],[49,56,15.2,24,20.4,25.7,0]],
    rake:[[5,84,-4.1,10.5,4.08,10.77,3.93,race]],
    // The road under the eastern end stays open. Keep the roof on a
    // cantilever past the last seats and support the end above traffic.
    piers:[[96,9.5,-.6,23.94],[84,27,-1,15.5]],
    risers:[[3.35,100,.31,2.51,21.65,23.23]]
  }],
  [3997407,{
    stamp:2002008945,features:1233151463,sheet:[3,3],base:427,wall:272,
    origin:[4680.6,3798.2],along:[22.2,12.7],
    cover:[
      [0xd8d9d7,5,[.1,68.65,.55,23.13],[.1,68.65,27.3,22.67]],
      [0xcaced0,0,[.1,68.65,27.3,22.67],[.1,68.65,45.25,22.65]],
      [0xccd0cf,0,[4.1,64.3,26.6,22.8],[4.1,64.3,28.8,25.91],
        [4.1,64.3,30.9,27.5],[4.1,64.3,33,27.92],[4.1,64.3,35.1,27.5],
        [4.1,64.3,37.2,25.91],[4.1,64.3,39.4,22.8]]
    ],
    rooms:[[.8,67.8,2.1,26,-1,3.78,1],[.9,67.7,25.9,44.8,-1.6,22.57,5],
      [21,45.2,44.7,52.7,-1.6,23.45,5],[23.5,43.9,52.7,62.2,-1.6,27.5,6],
      [26.1,45.4,-3.5,2.1,-.9,2.96,1],
      [37.5,42.8,38.6,51.2,21.9,27.56,0],[30.8,37.3,55,64.5,26.9,29.35,0]],
    rake:[[.8,67.8,2.1,26,3.76,15.48,3.65,race]],
    vault:2
  }],
  [3994890,{
    stamp:2238702834,features:2137196313,sheet:[4,5],base:268,wall:93,
    origin:[5497.6,6995.9],along:[8,-108.9],
    cover:[[0xdbdcda,10,[-2.7,104.53,-7.95,19.83],[1,101.14,25.43,17.33]]],
    rooms:[[1.6,99.4,4.6,24.6,-7.6,6.3,-1],[1.7,99.3,19.8,24.6,6.28,16.97,2],
      [7,96.5,24.6,29.9,-6,5.17,1],[29.8,72.4,24.6,31.2,5.17,9.95,1],
      [95.7,102.5,19.1,26.1,-7.6,5.9,1]],
    rake:[[.8,99,-16.2,4.61,-5.94,3.06,-7.75,blue,9],[1.6,99.4,4.6,19.8,6.28,13.73,6.13,blue,9]],
    braces:[[11,30.9,50.9,70.6,90.5],18.05,26.1,1.45,19.16,24.8,17.37]
  }],
  [3994889,{
    stamp:2276345018,features:366569127,sheet:[4,5],base:288,wall:54,
    origin:[5358.1,6933.6],along:[-8,108.9],
    cover:[
      // The leading edge turns towards the field at each end.
      [0xd6d6d5,0,[-58.7,-39,-23.18,19.73,4.86],[-62,-40,-12,18.56]],
      [0xd6d6d5,0,[-39,42,-18.32,19.73],[-40,43,-12,18.56]],
      [0xd6d6d5,0,[42,63.3,-18.32,19.73,-4.79],[43,67,-12,18.56]],
      [0xdbdcd9,9,[-62,67,-12,18.56],[-68.8,74.4,10.55,17.76],[-48,49,17.5,17.52]]
    ],
    rooms:[[-62.4,66,-6,12.3,-9.9,6.7,-1],[-61,65,7.7,12.3,6.68,17.28,2],
      [-49,-32.8,12.3,27.4,-1.1,5.62,1],[-13.7,1.3,12.3,29.9,-1.1,5.77,1],
      [43.9,53,12.3,29.8,-1.1,4.58,1],[60.3,70.8,9.3,23.2,-1.3,5.22,1],
      [19.2,29.6,8.4,15.9,16.8,23.94,1]],
    rake:[[-55,56,-31.5,-21.4,-7.43,-4.93,-9.92,blue,8],
      [-55,56,-21.4,-6,-4.93,4.18,-9.92,blue,8],[-61,65,-6,7.7,6.68,13.63,6.54,blue,9]],
    braces:[[-63.8,-47.5,-31.1,-14.3,2.6,19.6,36.6,52.8,69.1],5.8,27.57,-14.1,18.9,12,17.7]
  }],
  [3994873,{
    stamp:3105622650,features:3239240715,sheet:[4,5],base:219,wall:64,
    origin:[5433.6,7039.75],along:[108.9,8],
    rooms:[[-14.1,17.2,12.05,14.2,-2.8,13.74,0]],
    rake:[[-44,44,-29.75,-11.7,-1.6,4.85,-3.2,blue,7],
      [-50.45,50.45,-11.7,12.05,5.55,13.54,-3.2,0x99abad,7]]
  }],
  [3757167,{
    stamp:1834156413,features:1987408781,sheet:[-5,3],base:158,wall:61,
    origin:[-5341,4250],along:[-43,19],
    cover:[
      [0xb3b5b4,6,[-69.7,-31.7,-8.1,15.88,3.8],[-71,-32.6,14.85,15.39,3.8]],
      [0xcccec9,7,[-16.7,36.1,-6.5,15.64,-2.2],[-15.5,37.2,16.2,14.93,-2.2]],
      [0x9b9390,7,[36.1,90.3,-8.7,13.8,-2.2],[37.6,91.3,17.2,14.55,-2.3]]
    ],
    rooms:[[-101.2,-70.7,-8.57,7.3,-.9,6.01,1],[-69.8,-32.8,4.2,13.6,-.9,15.2,3],
      [-33.2,-15,15,20.1,4.68,14.21,2],[-15.6,36,4,15.6,-1,14.68,3],
      [-15.5,37.8,15.6,23.65,-1,15.42,3],[-11.8,32.9,23.65,28.5,-1,8.17,2],
      [36,89.6,5.3,14.5,-1,14.14,3],[83,91.1,14.5,25.6,-1,4.58,0]],
    rake:[[-69.6,-34.3,-4,4.2,2.16,6.57,-1,0x667877],[-15.4,35.9,-5.7,4,2.5,7,-1,0x647476],
      [36.1,89.4,-8.6,5.3,2.47,8.13,-1,0x777474]]
  }]
])

export function standPlan(r,s){
  const site=standPlans.get(r[0])
  if(!site||s.x!==1200*site.sheet[0]||s.z!==1200*site.sheet[1]||
    r[6]!==11||r[2]!==site.base||r[3]!==site.wall||r[4]!==site.wall||
    structureStamp(r)!==site.stamp)return
  // Direct skyline colours are pre-shaded. Check the rest of the
  // record, including the complete source contours, independently.
  let h=2166136261
  for(const c of JSON.stringify(r.slice(6)))h=Math.imul(h^c.charCodeAt(0),16777619)
  if((h>>>0)===site.features)return site
}

// Report the upper structure, including the cable masts. Handrails,
// seat backs and the thickness of the edge beam are excluded.
export function standPeak(site){
  let peak=site.braces?.[2]??0
  for(const [,,...rows] of site.cover??[])for(const line of rows)peak=Math.max(peak,line[3])
  for(const room of site.rooms)peak=Math.max(peak,room[5])
  return peak
}
