// 221 Abbotts Way. Trace on BA32_1000_4315 and the adjoining 4215.
// Each point is in pixels from NZTM (1762909.975,5915778) on the
// native 7.5 cm grid. See scripts/auckland/village-wings.md.
import {structureStamp} from './architecture-plan-stamp.js'
import {vicinityStamp} from './architecture-passage-stamp.js'
import {pathBounds} from './world-math.js'

const x=6909.975,z=3822,scale=.075
const bounds=[[0,[9180,2350,10440,2350,10440,2820,9180,2820]]]
const lots=[320920738,2239409227,1155448872,791866290]
const cache=new WeakMap()
function signed(s){
  if(!s.b||!s.r||!s.a||vicinityStamp(s,bounds,.5)!==108879377)return false
  const found=[]
  for(const [k,,p] of s.a){
    if(k!==7)continue
    const {a,b,c,d}=pathBounds(p,.1)
    if(c<918||a>998||b>282||d<235)continue
    found.push(structureStamp([0,p,0]))
  }
  return found.length===lots.length&&found.every((v,j)=>v===lots[j])
}

export function villageCourt(s){
  if(s?.i!==5||s.j!==3)return false
  if(!cache.has(s))cache.set(s,signed(s))
  return cache.get(s)
}

function near(b,pad){
  const r=b.size*.5+pad
  return Math.abs(b.cx-6977)<r+68&&Math.abs(b.cz-3853)<r+32&&
    villageCourt(b.region.at(6960,3865))
}

// The two central returns leave a planted island and a path to the pond.
// The portico and cafe sit on the same paved apron as the signed loop.
const drive=[133,171,150,140,175,125,210,141,219,181,222,214,242,250,271,279,
  283,287,296,288,312,281,351,246,612,503,587,526,574,548,573,563,579,577,
  590,584,605,586,628,579,664,561,686,546,699,529,709,506,726,443,881,477,
  865,539,874,557,886,561,903,557,940,533,989,613,788,774,659,741,607,711,
  576,694,550,675,505,719,497,720,202,441,250,393,255,382,249,369,217,341,
  199,329,180,323,161,328,128,350,90,351,52,381,22,348,85,281,112,241]
const gardenWalk=[139,391,159,379,219,440,263,476,482,688,527,724,507,751,451,715,
  278,551,250,529,185,469,130,414]
const porch=[482,706,541,662,611,711,652,729,678,735,671,780,641,755,603,729,
  572,741,544,739,507,754]
const front=[670,731,790,769,991,607,1003,625,1068,651,1079,696,790,845,660,815]
const door=[788,772,985,609,994,625,790,792]
// Match the visible drive edge in front of the gallery, including the
// short splay before the two amber rules. No legal bay use is inferred.
const turn=[765,716,789,664,907,593,969,571,988,606,798,770,774,765]

function lines(x,z,bearing,stations,lo,hi){
  const c=Math.cos(bearing*Math.PI/180),s=Math.sin(bearing*Math.PI/180)
  return stations.map(u=>[x+c*u-s*lo,z+s*u+c*lo,x+c*u-s*hi,z+s*u+c*hi])
}

// The lower paved court runs under the terrace and meets path
// 134493421. Keep the observed planted border on either side.
const lower=[1185,518,1258,473,1265,468,1270,408,1420,312,1436,326,
  1491,375,1525,392,1314,519,1262,504,1199,541]

const white=[
  ...lines(342,259,44.6,[33,66.5,99,133,166,199.5,232,266.5,299,333],-13,48),
  ...lines(258,385,44.6,[39,72.5,106,139.5,173,205.5,241,275.5,309.5,343.5,378],2,67),
  ...lines(721,443,14.3,[36,68.75,101.5,134],2,54)
]
const amber=lines(941,518,59.6,[53.5,99.5],10,59)

export function villagePaint(g,ink,b,pad=0,s=null){
  if(s?!villageCourt(s):!near(b,pad))return
  g.save()
  g.transform(scale,0,0,scale,x-(s?.x??0),z-(s?.z??0))
  const patch=(points,colour)=>{
    g.beginPath()
    g.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
    g.closePath()
    g.fillStyle=colour
    g.fill()
  }
  const rules=(rows,colour)=>{
    g.beginPath()
    for(const [x,z,u,v] of rows){g.moveTo(x,z);g.lineTo(u,v)}
    g.lineWidth=1.32
    g.lineCap='butt'
    g.strokeStyle=colour
    g.stroke()
  }
  const path=s?'#00cf00':'#00e9bf'
  for(const q of [gardenWalk,porch,front,door,lower])patch(q,path)
  patch(drive,ink.tar)
  patch(turn,ink.tar)
  rules(white,ink.roadWhite)
  if(s)rules(amber,ink.roadAmber)
  g.restore()
}

// Amber on the near surface is a pair of physical paint strips.
// Subdivide against the terrain triangles like the nearby apron edges.
export function villageRules(b,panel){
  if(!b.covers(6981,3867)||!villageCourt(b.region.at(6960,3865)))return
  for(const [a,c,d,f] of amber){
    const t=.0495/Math.hypot(d-a,f-c),dx=(c-f)*t,dz=(d-a)*t
    const at=(u,v,k)=>[x+scale*u+k*dx,z+scale*v+k*dz]
    panel([at(a,c,1),at(d,f,1),at(d,f,-1),at(a,c,-1)],0xd6ad53,.142)
  }
}
