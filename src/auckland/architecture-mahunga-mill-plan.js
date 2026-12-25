// The original compound outline 4076293 overlaps two separate vehicle
// approaches and misses the office. Keep the same identifier. Only
// replace that envelope on the exact registered 3_8 street inventory.
import {depotSite} from './architecture-depot-plan.js'
import {inventory} from './architecture-renewed.js'
import {roofIdentity} from './roof-levels.js'
import {laneStamp} from './architecture-plan-stamp.js'

export const axis=[3702.5,9730.25,Math.atan2(-14.6,69.1)+.0102]
// Nine divisions on the east apron. The paired reserved spaces and
// their transfer aisle stay empty. Mark all six regular bays but
// sample parked vehicles only in the four with aerial occupancy.
export const edges=[40.4,42.88,45.36,47.88,51.22,53.73,56.22,58.7,61.18,63.7]
export const mill=depotSite({
  i:3,j:8,axis,stamp:2187699642,counts:[57535,76185],
  former:[[4076293,2729479158,2234344328,[32495,166,1488624211]]],
  routes:[[603069306,3224974887],[613114609,4043785899],[1428432986,2502840415],
    [1511159897,2076710584],[1511159898,3153411879]],
  cuts:[],
  units:[{
    id:4076293,base:5.2,eave:12.96,peak:15.76,tone:0xcacbca,
    trace:[[.48,-.13],[.48,64.16],[45.7,64.16],[45.7,71.12],[57.87,71.12],
      [57.87,64.16],[61.21,64.16],[61.21,37.08],[70.92,37.08],[70.92,-.13]],
    yards:[
      [[.02,-.04],[.02,-20.12],[45.27,-20.12],[47.11,-20.53],[68.07,-20.53],
        [71.84,-21.68],[75.79,-23.04],[76.24,-9.38],[72.01,-7.02],[70.53,-6.27],[71.77,-4.31],
        [78.07,-3.31],[79.13,8.56],[81.2,32.61],[79.31,32.61],
        [78.56,35.92],[78.98,40.07],[75.18,51.76],[75.49,63.57],
        [77.06,64.27],[77.3,68.72],[62.4,68.72],[61.09,64.4],
        [61.09,36.95],[70.87,36.95],[70.87,-.04]],
      [[.38,64.07],[37.94,64.07],[37.94,68.53],[33.21,71.8],[30.82,75.02],[.38,74.02]]
    ],
    painted:true,
    bays:[1,5,6,8].map(i=>[65.06,(edges[i]+edges[i+1])/2,edges[i+1]-edges[i],-1,0])
  }]
})
export const point=mill.point

export function registerMill({b,r}){
  if(!r||inventory(b)!==mill.stamp)return
  if(mill.routes.some(([id,sig])=>!r.some(a=>a[0]===id&&laneStamp(a)===sig)))return
  const [[id,plain,detail]]=mill.former
  const k=b.findIndex(a=>a[0]===id),row=b[k]
  if(!row||row.length>14||row[9]||row[10]?.length||row[11]?.length||row[12]?.length)return
  if(roofIdentity(row)!==(row[13]?.length?detail:plain))return
  b[k]=JSON.parse(mill.units[0].record)
}
