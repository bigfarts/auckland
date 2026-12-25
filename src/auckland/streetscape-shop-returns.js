// Auckland 2024–25 aerials and 2024 surface heights. See retail-returns.md.
// Service ground, independent of the current shop signs, stalls or rights of way.
// Rings are in local metres and checked against the plans bounding each opening.
import {courtFlight} from './architecture-court-flight.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {pathBounds} from './world-math.js'

const sites={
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

export function shopReturns(tile,key){
  const groups=sites[key]
  if(!groups)return
  const parts=[]
  for(const [guards,finish,p] of groups){
    if(!guards.every(([id,stamp])=>{
      const row=tile.b.find(r=>r[0]===id)
      return row&&structureStamp(row)===stamp
    }))continue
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
