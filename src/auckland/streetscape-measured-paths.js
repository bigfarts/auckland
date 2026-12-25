// LINZ Auckland Council urban aerials, BB32 1000 0632 and 0633.
// OSM geometry © OpenStreetMap contributors. Derived widths in cm,
// added intermediate nodes in the 5 cm units of the mapped walk.
// See scripts/auckland/survey-additions.md for controls and limits.
import {laneStamp} from './architecture-plan-stamp.js'
import {registerWalkGaps} from './streetscape-sections.js'

import {fitSurveyRuns,fitGuideRuns} from './streetscape-path-fit.js'
import {surveyedRuns} from './streetscape-path-geometry.js'
import {streetAxes} from './streetscape-axes.js'

export const pathSurveys={
  ...surveyedRuns,
  ...streetAxes,
  // Lloyd Elsmore Park. The two paths run beside the floodlights.
  // LINZ BA32 1000 4528, see scripts/auckland/turf-lights.md.
  '11_4':{
    ways:[
      [1182155692,3641102890,'',{edits:[[2,1,[3136,21359,3094,21300]]]}],
      [1182155694,1862489833,'',{edits:[[1,0,[2217,20131,2882,21144]]]}],
      [1182155695,158890472,'',{edits:[[1,1,[2704,19874,3154,20559]]]}]
    ]
  },
  '12_11':[
    [1395882275,1493521380,{width:178}],
    [1363518355,1400651087,{width:176,bends:[
      [2,[18363,9653,18435,9361,18563,8837,18653,8447,18733,8096,
        18806,7784,18915,7338,19091,6639,19191,6232]]
    ]}],
    [1395882274,3830659496,{width:165,bends:[
      [2,[17766,9918,18105,9997]],
      [1,[17124,9760,17399,9827,17579,9875]]
    ]}],
    // Each omission identifies a side and the end nodes of complete
    // road segments. Keep crossways, ramp stubs and mapped paths.
    [541165353,2053485905,{gap:[-1,4]}],
    [541165354,3080948165,{gap:[1,6]}],
    [541165356,861413590,{gap:[-1,1,2,3,4,5,6]}],
    [1018655027,161483761],
    [1363518354,2638453668],
    [1395882276,908306851],
    [1455982018,3020119969],
    [1455982023,916900603],
    [1455982227,4090790118]
  ]
}

export function fitMeasuredGuide(data){
  fitGuideRuns(data,pathSurveys)
}

// A separately mapped path can cover a verge for part of a street.
// Verify all source runs and their connections before fitting any.
// Only add points between existing nodes, in descending index order.
export function fitMeasuredPaths(roads,i,j,objects){
  const plan=pathSurveys[i+'_'+j]
  if(!plan)return false
  if(plan.ways)return fitSurveyRuns(objects,plan)
  const jobs=[]
  for(const [id,stamp,change] of plan){
    const rows=roads.filter(r=>r[0]===id)
    if(rows.length!==1||laneStamp(rows[0])!==stamp)return false
    if(change)jobs.push([rows[0],change])
  }
  for(const [r,{gap,width,bends}] of jobs){
    if(gap)registerWalkGaps(r[0],r[7],gap)
    if(width)r[2]=width
    if(bends)for(const [index,points] of bends)r[7].splice(2*index,0,...points)
  }
  return true
}
