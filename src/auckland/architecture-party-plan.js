// A single archive ring can contain several party walls and different
// roof structures. Retain its owner, interior courts and unrelated tiers.
// See scripts/auckland/party-front.md for the cut through the shared wall.
import {laneStamp} from './architecture-plan-stamp.js'
import {plateStamp} from './architecture-plate-plan.js'

export const axis=[860,-1079.92,-.021]
export const point=(u,v)=>[860+.99977951*u-.02099846*v,-1079.92-.02099846*u-.99977951*v]
const streets=[[4309646,1122971294],[579039187,427122583],
  [945298985,4027250362],[1082248191,2031864767]]
const original=[3919001,[8600,1194,8628,954,8634,955,8635,948,8647,949,8652,900,8641,899,8664,702,9266,738,9255,924,9296,926,9307,741,9326,742,9330,664,9351,664,9353,617,9501,627,9497,576,9573,317,9545,316,9524,190,9547,186,9538,135,9571,130,9606,155,9607,179,9618,179,9641,88,9800,64,9887,160,9824,322,9844,330,9798,444,9782,448,9690,692,9661,689,9656,777,9674,784,9648,852,9632,846,9577,987,9513,986,9511,1150,9480,1150,9478,1166,9469,1181,9453,1189,9435,1189,9437,1335,9298,1338,9295,1168,9208,1169,9212,1340,9069,1343,9069,1194],200,50,50,13487305,4,1,0,"",[[151,[8665,715,8645,895,8655,925,8625,985,8605,1195,8725,1195,8735,1165,8755,1165,8765,1195,8825,1195,8855,1165,8865,1115,8825,1085,8825,1035,8765,1015,8755,1045,8725,1035,8725,975,8745,955,8795,965,8905,955,8925,975,9175,965,9185,975,9175,1005,9065,1015,9075,1035,9065,1345,9215,1335,9205,1175,9235,1155,9295,1175,9295,1335,9375,1335,9435,1315,9435,1195,9485,1145,9505,1145,9515,1085,9505,1005,9485,985,9365,985,9355,1005,9315,1015,9255,1005,9255,985,9295,965,9295,935,9255,915,9265,755,9045,725,8685,705]],[151,[9325,745,9355,745,9365,725,9445,725,9455,755,9555,765,9615,755,9635,775,9655,755,9645,725,9695,675,9695,655,9355,615]],[151,[9655,95,9655,145,9695,225,9775,295,9825,315,9865,215,9845,195,9835,115,9775,105,9755,85]]],[[9637,253,9636,260,9702,282,9740,287,9697,254,9672,217,9642,241,9642,253],[9574,214,9588,275,9603,212]],null,[19,8679,917,17,37,12,8973,936,44,24,10]]
const joint=[8640,952],inside=[9069,965]

// The upper contour followed the projecting louvers and crossed the
// lower gables. End it at the party wall. Include the covered driveway
// mouth in the walking outline, stopping before the private interior.
function front(r){
  const row=r.slice(),[height,path]=r[10][0]
  row[1]=[8614,1200,...joint,...r[1].slice(8,-2),9069,1191,
    8817,1196,8816,1158,8773,1159,8774,1197]
  row[10]=[[height,[...path.slice(0,4),...joint,...inside,...path.slice(44)]],...r[10].slice(1)]
  return row
}
const active=front(original)
const signed=new Set([plateStamp(active),plateStamp(active.slice(0,12))])
export const grahamSpan=[89236,118104,[7730,995,2889136027,active]]

export function grahamFront({b,r}){
  const i=b.findIndex(row=>row[0]===3919001)
  if(i<0||!r||streets.some(([id,h])=>!r.some(q=>q[0]===id&&laneStamp(q)===h)))return
  const row=b[i]
  if(plateStamp(row)!==(row[13]?1925752973:2754476715)||row[9]||row.length>14)return
  b[i]=front(row)
}

export function partyPlan(row){
  if(row?.[0]!==3919001||!signed.has(plateStamp(row))||row[9]||row.length>14)return
  const rear=row.slice()
  rear[1]=[...row[1].slice(2,-10),...inside]
  return rear
}
