// Ostend Domain clubhouse. See scripts/auckland/ostend-club.md.
// LINZ and Auckland 2024 elevation data (CC BY 4.0).
import {countedPlan} from './architecture-counted-floors.js'

const club={
  source:[4265028,[8406,11036,8456,11000,8505,11068,8561,11029,8727,11266,8617,11343,
    8611,11334,8598,11342,8550,11274,8562,11266,8450,11107,8455,11103],
    23,30,47,8753291,1,1,1,'',[],[],[219,22,13,29,402,-36,75,19,228,334,-53]],
  // The two roofs are separated by a narrow deck at grade. Their
  // shared outer plan includes that passage but no parking-side bay.
  outline:[8404,11040,8452,11008,8501,11081,8570,11033,8731,11269,8615,11349],
  kind:7,levels:1,wall:26,peak:49,roof:1,fitted:[223,22,17,25,402,-46],
  span:[52027,193,1696780787,7897982]
}
// Two small circular lids share one archived service plan. Keep
// the identity and a narrow waist in the overview. Walking uses
// the two scanned circles, with clearance between them.
const pair={
  source:[4265022,[8395,11113,8425,11093,8470,11160,8440,11180],24,26,26,5989986,9,1,0],
  outline:[
    8435,11117,8433,11113,8430,11109,8426,11106,8422,11104,8417,11104,
    8412,11104,8408,11106,8404,11109,8401,11113,8399,11117,8399,11122,
    8399,11127,8401,11131,8404,11135,8408,11138,8412,11139,8417,11140,
    8422,11139,8426,11137,8430,11142,8427,11146,8425,11150,8424,11155,
    8425,11160,8427,11164,8430,11168,8433,11171,8438,11173,8443,11173,
    8447,11173,8452,11171,8456,11168,8459,11164,8460,11160,8461,11155,
    8460,11150,8459,11146,8456,11142,8452,11139,8447,11137,8443,11136,
    8438,11137,8433,11139,8430,11135,8433,11131,8435,11127,8435,11122
  ],
  kind:6,levels:1,wall:23,peak:27,span:[51933,22,362235966,5332313],
  tanks:[
    {x:26041.70,z:-6087.82,r:1.827,base:2.18,lip:4.378,peak:4.687,power:1,family:0,tint:0x878d84},
    {x:26044.26,z:-6084.51,r:1.849,base:2.50,lip:4.714,peak:5.130,power:1,family:2,tint:0x646966,wall:0x27343b}
  ]
}
const box={
  source:[4265025,[8360,11219,8346,11194,8414,11157,8427,11181],23,24,24,10723987,9,1,0],
  outline:[8345,11196,8413,11160,8427,11186,8358,11221],
  kind:6,levels:1,wall:23,peak:25,span:[52005,22,31342883,9605506],
  axis:[26038.562,-6080.92,-.47852]
}
export const clubPages={'21_-6':{size:[62401,83391],sites:[club,pair,box]}}
export const clubAxis=[26056.1,-6097.1,.972]
export const veranda={board:2.682,edge:-3.2,back:1.564,
  left:.872,right:29.397,first:13.22,last:17.08,tread:.309,rise:.151}
const [a,b,angle]=clubAxis,c=Math.cos(angle),s=Math.sin(angle)
const local=(x,z)=>[(x-a)*c+(z-b)*s,(z-b)*c-(x-a)*s]
const keys=q=>[q.source[5],q.span[3]].map(tone=>JSON.stringify(countedPlan(q,tone)))
const signatures=keys(club),tanks=keys(pair),panels=keys(box)
export function ostendStore(r){
  if(r?.[0]===pair.source[0]&&tanks.includes(JSON.stringify(r)))return pair
  if(r?.[0]===box.source[0]&&panels.includes(JSON.stringify(r)))return box
}
export function betweenTanks(r,x,z,radius){
  return r[0]===pair.source[0]&&ostendStore(r)===pair&&
    pair.tanks.every(q=>Math.hypot(x-q.x,z-q.z)>q.r+radius)
}

export function isClub(r){
  return r?.[0]===club.source[0]&&signatures.includes(JSON.stringify(r))
}
export function clubOpening(r,x,z,radius){
  if(!isClub(r))return false
  const [u,v]=local(x,z)
  return u>-.418+radius&&(u<veranda.left-radius||v<veranda.back-radius)
}

export function clubFloor(x,z,world){
  if(x<26040||x>26077||z< -6102||z> -6063)return
  const [u,v]=local(x,z)
  const {board,edge,back,left,right,first,last,tread,rise}=veranda
  if(u<-.428||u>right||v<edge-3*tread||v>13.25)return
  if(!isClub(world?.at?.(x,z)?.b?.find(r=>r[0]===club.source[0])))return
  if(u<left)return v>=-.21?2.647:undefined
  if(v>=edge&&v<=back)return board
  if(u>=first&&u<=last&&v<edge)return board-rise*Math.ceil((edge-v)/tread)
}
