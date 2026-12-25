// Completed 30 Daldy Street. See scripts/auckland/daldy.md for the dated
// evidence. The site plan, access nodes and dock are from OpenStreetMap
// contributors, way 293128269 v6. Distances in the model are metres.
import {laneStamp} from './architecture-plan-stamp.js'
import {inventory} from './architecture-renewed.js'

const old=[
  [8883084,[3918943,[3533,9868,3599,9892,3568,9979,3501,9955],33,254,254,9935772,4,7,0]],
  [13354432,[3918945,[3669,10019,3707,9909,3772,9932,3734,10042],33,254,254,14604499,4,7,0]],
  [13354947,[3918946,[3707,9909,3669,10019,3601,9996,3639,9886],32,687,696,14670550,4,20,1]],
  [12697017,[3955061,[3634,9895,3532,9864,3538,9847,3544,9850,3632,9563,3737,9595,3705,9700,3717,9704,3706,9740,3686,9734,3674,9775,3694,9781,3672,9852,3649,9845],33,254,254,13947084,4,7,0]],
  [0,[3955091,[4381,9880,4271,10220,4139,10178,4240,9864,4258,9870,4267,9843],31,213,213,11841703,4,6,0]],
  [11841450,[3955092,[4184,9782,4174,9811,4186,9815,4070,10148,3867,10076,3983,9744,4033,9762,4043,9733],35,95,95,13091516,4,3,0,'',[[208,[4045,9735,4015,9785,4015,9845,3975,9905,3925,10095,4065,10145,4175,9855,4185,9785]]],[]]]
]
const routes=[[1091817341,2713958974],[1116238529,2146578528],[1189579672,3433062807],
  [1189579674,1689332774],[1189579682,2274212716],[1462240623,2012062838]]

// The former office fragments include one packed plan (3955091).
// Two further shells cover today's pedestrian way and parking aisle.
// Check the packed bounds and every position byte of each separately.
export const daldySpan=[43698,62178,[14253,46,3532984553,null],
  [30856,36,1958729980,null],[31423,66,1292496446,null]]
export const daldyID=-293128269
export function daldyFormer(id){return old.some(([,r])=>r[0]===id)}
export const daldyLinks=[
  [3955062,2754585392,3,1091817341,2713958974,0,[32,50,0,3,1,1],daldyID,1541688781],
  [3954692,3457867037,1,1505420779,3957007977,0,[32,50,0,1,1,1],daldyID,1541688781]
]
export const axes=[367.438,-1452.145,.3386232]
export const width=78.68,depth=50.22,centre=39.47,halfGap=2.93
export const lobbyTop=8.35,ledge=33.1,attic=37.2,crown=40.4
export const setback=2.9
export const wings=[[0,centre-halfGap],[centre+halfGap,width]]
export const screens=[[8.3,16.2,29.9,32.9],[48.9,16.2,70.5,32.9]]
const [x,z,a]=axes,c=Math.cos(a),s=Math.sin(a)
export function coordinate(u,v){return [x+c*u-s*v,z+s*u+c*v]}
const path=[3675,9479,4020,9600,4048,9610,4075,9619,4418,9740,4334,9977,4249,10214,
  4094,10158,3907,10093,3881,10084,3851,10073,3507,9952,3591,9715]
const plate=(y,[l,t,r,b])=>[Math.round((y-3.2)*10),[[l,t],[r,t],[r,b],[l,b]]
  .flatMap(([u,v])=>coordinate(u,v).map((m,k)=>Math.round((m+(k?2400:0))*10)))]
const tiers=[
  ...wings.map(([l,r],k)=>plate(attic,[l+(k?0:setback),setback,r-(k?setback:0),depth-setback])),
  ...screens.map(q=>plate(crown,q))
]
function current(){
  return [daldyID,path.slice(),32,299,299,0x85888a,5,7,0,'30 Daldy Street',tiers.map(([y,p])=>[y,p.slice()]),[]]
}
const active=JSON.stringify(current())
export function daldyPlan(r){return r[0]===daldyID&&JSON.stringify(r)===active}

// Way 1115395821 v1 (2022) divides the Daldy footway from stop 1072.
// Match both runs together including the empty height and type.
const formerFence='[4,0,"",[4303,10170,4366,9988,4389,9996]]'
export function replaceDaldy(rows,roads,lines){
  const sky=!roads
  if(inventory(rows)!==(sky?676195082:3945251610))return
  if(!sky&&routes.some(([id,stamp])=>!roads.some(r=>r[0]===id&&laneStamp(r)===stamp)))return
  const indices=[]
  for(const [swatch,source] of old){
    if(sky&&!swatch)continue
    const k=rows.findIndex(q=>q[0]===source[0])
    if(k<0)return
    const expected=source.slice()
    if(sky)expected[5]=swatch
    if(JSON.stringify(rows[k])!==JSON.stringify(expected))return
    indices.push(k)
  }
  indices.sort((a,b)=>b-a)
  for(const k of indices)rows.splice(k,1)
  rows.splice(indices.at(-1),0,current())
  if(!sky&&lines){
    const k=lines.findIndex(q=>q[0]===4&&q[3]?.length===6&&JSON.stringify(q)===formerFence)
    if(k>=0)lines.splice(k,1)
  }
}
