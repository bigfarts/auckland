// Auckland 2024–25 aerials and 2024 surface heights. See retail-returns.md.
// Service ground, independent of the current shop signs, stalls or rights of way.
// Rings are in local metres and checked against the plans bounding each opening.
import {courtFlight} from './architecture-court-flight.js'
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'
import {pathBounds,within} from './world-math.js'

// The short walls on either side fix both the service lane and inset.
const frontage=[616747871,3905365185]
const westCourt=[[4161614,425832961],[4161770,3457957865]]
const eastCourt=[[4161614,425832961],[4161768,1941801042],[4161766,816305922]]
const sites={
  '3_8':[
    // Two separate courts off Walmsley Road. Leave the planted strip,
    // larger corner lawn and planting immediately behind the shed open.
    [westCourt,-1,
      [588.29,1105.81,591.28,1105.07,592.61,1109.5,593.27,1109.95,599.35,1108.28,
        598.59,1103.88,598.96,1101.48,601.95,1100.8,605.88,1101.91,608.02,1109.25,
        609.82,1110.14,614.6,1128.68,608.78,1130.35,607.75,1131.38,607.68,1134.18,
        607.74,1136.74,609.06,1138.47,602.32,1140.16,598.23,1141.27,595.61,1132.82],frontage],
    [eastCourt,1,
      [611.8,1106.76,622.89,1104.3,625.43,1108.59,627.93,1116.55,629.63,1116.03,
        630.1,1117.9,627.35,1118.63,629.95,1128.43,630.81,1132.26,623.68,1134.28,
        622.53,1130.08,617.73,1127.77,616.88,1126.22],frontage],
    [eastCourt,-1,
      [612.95,1111.03,624.77,1107.78,625.43,1108.6,627.93,1116.6,625.91,1118.03,
        615.49,1120.87]],
    // The west service drive and the east parking aisle continue behind
    // the shops. Stay off the storage yard and the outer hedge.
    [westCourt,1,
      [561.24,1095.66,574.63,1090.49,584.08,1089.24,585.59,1094.55,589.44,1096.81,
        591.36,1105.2,588.3,1106.0,588.1,1105.35,576.03,1108.63,579.02,1119.46,
        569.66,1122.03,570.42,1124.93,561.97,1127.31,566.34,1143.46,567.68,1149.21,
        564.54,1150.2,556.14,1118.78,560.81,1117.13,565.45,1111.69]],
    [eastCourt,1,
      [611.43,1105.23,614.5,1103.67,612.9,1095.05,615.33,1092.93,621.44,1091.78,
        625.58,1091.04,628.25,1089.28,639.79,1086.01,641.77,1088.42,646.03,1087.83,
        652.2,1109.39,650.67,1115.64,652.18,1126.21,648.43,1127.29,647.55,1123.56,
        644.95,1113.93,644.26,1111.62,637.88,1090.61,629.45,1093.24,633.33,1106.12,
        625.4,1108.65,622.88,1104.54,611.91,1107.09]]
  ],
  '0_0':[
    // Keep the hedge between the service driveway and the marked court.
    [[[3922686,2802389543],[3922254,2076280436]],-1,
      [744.35,159.35,747.55,168.7,719.55,179.45,717.3,173.13,723.6,170.76,
        722.36,167.04,737.01,161.59,736.73,160.94,740.91,159.35,741.2,160.21]],
    // The dark open lane ends at the roof return.
    [[[3922378,3111058848],[3922250,4254477443],[3922253,1757037139]],1,
      [752.3,176.2,755.1,172.2,761.19,171.8,761.47,174.3,761.15,177.44,757.92,177.35,755.65,177.24]]
  ],
  '-1_-16':[
    // Concrete extends through the opening under the east awning.
    [[[-775440810,385183746],[-775440808,2824626097],[-1585467826,1342659896]],-1,
      [705.6,138.16,718.59,137.03,718.48,136.56,722.07,136.24,722.32,139.85,
        722.6,142.65,719.1,142.2,719.09,139.79,705.9,140.5]]
  ]
}

function current(tile,guards){
  return guards.every(([id,stamp])=>{
    const rows=tile.b.filter(r=>r[0]===id)
    return rows.length===1&&structureStamp(rows[0])===stamp
  })
}

// Only audited road-facing courts can exclude an estimated column.
// Footprints alone say nothing about whether a forecourt has a lamp.
const entrances=new Set()
for(const groups of Object.values(sites))for(const [,,,way] of groups)if(way)entrances.add(way[0])
export function serviceEntrance(world,id,x,z){
  if(!entrances.has(id))return false
  const tile=world.at(x,z)
  if(!tile)return false
  const groups=sites[tile.i+'_'+tile.j]
  if(!groups)return false
  const lanes=tile.r.filter(r=>r[0]===id)
  if(lanes.length!==1)return false
  const stamp=laneStamp(lanes[0])
  return groups.some(([guards,,p,way])=>way?.[0]===id&&way[1]===stamp&&
    within(p,x-tile.x,z-tile.z)&&current(tile,guards))
}

export function shopReturns(tile,key){
  const groups=sites[key]
  if(!groups)return
  const parts=[]
  for(const [guards,finish,p] of groups){
    if(!current(tile,guards))continue
    parts.push({p,finish,...pathBounds(p)})
  }
  if(courtFlight(tile)){
    // The open ground storey continues under the upper retail block.
    const p=[683.26,136.26,718.75,133.28,718.8,135.56,722.07,135.38,
      722.21,136.68,719.01,137.57,683.58,140.48]
    parts.push({p,finish:-1,...pathBounds(p)})
  }
  return parts
}
