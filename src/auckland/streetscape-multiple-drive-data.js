// Observed along street / inland metres at the unmodified pedestrian
// approach. Each drive records its own way and archive signature,
// inner and outer points, inside half-width and crossing half-width.
// See scripts/auckland/multiple-drives.md.
const records=new Map([
  [3846183,{sheet:'-2_-7',before:1979497508,
    aprons:[
      [[-2.068,3.515],[-.364,7.599],[-2.56,7.762],[-2.626,3.264]],
      [[-3.34,20.161],[3.54,19.068],[5.37,23.412],[-5.021,23.845]]
    ],
    lanes:[
      [31520706,3312753571,-4.068,8.316,-4.737,-2.641,2.122,2.373],
      [31520714,1670998955,-3.907,24.276,25.672,24.196,1.247,1.369]
    ]
  }],
  [4132390,{sheet:'9_10',before:1896213121,lanes:[
    [61381775,1593642589,3.207,13.65,1.629,-1.698,1.161,1.139],
    [61381775,1593642589,9.362,12.016,6.484,-2.277,1.193,1.115]
  ]}],
  [4132434,{sheet:'9_10',before:4014298463,garden:[1364908634],lanes:[
    [61381775,1593642589,13.488,15.92,5.319,-2.771,1.167,1.192],
    [65630599,1236849699,-2.25,10.39,-20.661,17.59,1.526,1.244]
  ]}]
])

export function driveSurvey(m){
  const plan=records.get(m.id)
  if(!plan||!m.s?.b||plan.sheet!==m.s.i+'_'+m.s.j)return
  // Keep a replacement row or an ambiguous duplicate out of both the
  // street and house planners, including when sheets stream separately.
  const rows=m.s.b.filter(row=>row[0]===m.id)
  if(rows.length===1&&rows[0]===m.r)return plan
}
