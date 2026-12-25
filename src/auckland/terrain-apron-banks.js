// The paired driveways at Greenridge Court each have a visible
// retaining edge on one side. The 1 m raster alone spreads part of
// the rise across the seal. Local u,v, estimated crest and toe from
// opposite sides of that edge, in NZVD2016. Feather both open ends.
import {headwall} from './terrain-headwall.js'
import {structureStamp,laneStamp} from './architecture-plan-stamp.js'
import {driveSurvey} from './streetscape-multiple-drive-data.js'

const front=[
  [.285,8.62,42.81,42.48,0],
  [.073,7.48,43.401,42.527],
  [-.404,6.28,43.524,42.681],
  [-1.086,5.14,43.624,42.847],
  [-1.516,4.31,43.711,42.982],
  [-1.859,3.29,43.723,43.127],
  [-2.051,2.61,43.616,43.176,.79],
  [-2.126,1.62,43.438,43.298,0]
]
const rear=[
  [17.415,22.491,44.406,43.712,0],
  [15.616,22.518,44.537,43.641],
  [13.416,22.56,44.586,43.521],
  [11.064,22.523,44.564,43.347],
  [9.248,22.397,44.544,43.198],
  [7.898,22.182,44.394,43.016],
  [6.721,21.787,44.176,42.848],
  [5.877,21.149,43.714,42.626],
  [5.117,19.938,43.294,42.387,.796],
  [4.722,18.614,42.552,42.228,0]
]

const point=([u,v,...profile])=>[
  -2075.760032-.688125594*u+.725591598*v,
  -7473.760056-.725591598*u-.688125594*v,...profile
]
export function apronBanks(s,put){
  const id=3846183,r=s.b?.find(r=>r[0]===id)
  if(!r||structureStamp(r)!==2715651337)return
  const plan=driveSurvey({id,r,s})
  if(!plan||!plan.lanes.every(([id,stamp])=>s.r?.some(r=>r[0]===id&&laneStamp(r)===stamp)))return
  for(const profile of [front,rear]){
    headwall(e=>put({...e,spec:'wood',apron:true}),profile.map(point),false)
  }
}
