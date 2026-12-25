// Ostend Domain on Waiheke. Reviewed apron edges and surviving paint in
// 7.5 cm pixels from BA33_1000_2905. See scripts/auckland/domain-apron.md.
import {structureStamp} from './architecture-plan-stamp.js'
import {vicinityStamp} from './architecture-passage-stamp.js'
import {pathBounds} from './world-math.js'

const x=26035.2,z=-6086.4,step=.075
const bounds=[[0,[8250,11160,8780,11160,8780,11789,8250,11789]]]
const features=[[4,352282275],[4,4293465423],[4,1851174180],[7,2231796470]]
const cache=new WeakMap()
function fits(s){
  if(!s.b||!s.a||!s.r||vicinityStamp(s,bounds,.5)!==1041295836)return false
  let count=0
  for(const [kind,,p] of s.a){
    if(kind!==4&&kind!==7)continue
    const {a,b,c,d}=pathBounds(p,.1)
    if(c<825||a>878||b>1178.9||d<1116)continue
    const target=features[count++]
    if(!target||kind!==target[0]||structureStamp([0,p,0])!==target[1])return false
  }
  return count===features.length
}

export function domainCourt(s){
  if(s?.i!==21||s.j!==-6)return false
  if(!cache.has(s))cache.set(s,fits(s))
  return cache.get(s)
}

// The two approaches pass either side of the pale island. Keep the
// observed turn around the south corner of the enclosure and the
// short concrete landing in front of the gap in its west fence.
const apron=[9,108,100,58,123,70,141,61,178,49,396,364,406,354,
  419,365,262,545,615,860,595,885,535,858,451,839,383,820,
  319,816,221,803,145,792,78,780,26,769,35,736,51,711,60,698,
  63,674,70,649,80,618,76,586,62,561,53,536,32,510,4,492,
  -20,453,-38,424,-38,393,-80,351,-86,313,-85,288,-74,243,
  -53,189,-32,167,-7,159,4,139]
const entry=[73,730,102,722,129,724,175,736,199,737,220,743,243,776,237,805,
  216,804,182,787,151,774,104,764,72,745]
export const domainIsland=[228,762,231,750,241,740,257,732,278,731,298,737,310,744,318,754,
  321,765,314,777,296,785,274,785,256,780,240,776,232,771]
// The registered sport rectangles cover the painted area. Continue
// paving across the remaining 20–55 cm to the measured fence lines.
// Keep the centre clear of these strips on the low-resolution atlas.
const edge=[
  [569.5,194.4,933.8,519.1,916.9,520.1,570.5,211.3],
  [933.8,519.1,621,869.9,620.1,853,916.9,520.1],
  [621,869.9,256.8,545.2,273.7,544.2,620.1,853],
  [256.8,545.2,569.5,194.4,570.5,211.3,273.7,544.2]
]
const walk=[359,407,380,385,394,386,403,383,370,424]
const porch=[242,169,266,153,281,176,257,192]
const edging=[272,186,276,183,400,360,395,365]

function bank(x,z,degrees,stations){
  const angle=degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
  const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  return stations.map(([u,v,a,b])=>[...at(u,v),...at(a,b)])
}
// Truncate at the last clear paint in the worn row against the club.
const paint=[
  ...bank(190,72,55.5,[[1.75,0,0,65],[35,0,33.4,58],[68.75,0,67.5,44],
    [101.75,0,101.4,18],[145.4,5,145.7,18],[178.9,5,180.7,66],
    [212.4,5,213.1,66],[245.3,5,247,66],[278.9,0,280.7,66],
    [312.5,0,313.7,61],[345.4,0,346.6,62]]),
  ...bank(85,277,51.8,[[-61.9,-72,-62.9,44],[-28.6,-72,-29.8,48],
    [4.6,-72,3.9,48],[38,-72,37.5,55],[70.1,-69,70.8,58],
    [103.9,-70,103.9,69],[138,-69,137.1,70],[170.1,-69,170.8,69],
    [204.5,-69,203.3,69],[-62.4,-4.1,204,2.1]])
]

export function domainPaint(g,ink,b,pad=0,s=null){
  if(s){
    if(!domainCourt(s))return
  }else{
    const r=b.size*.5+pad
    if(Math.abs(b.cx-26067)>r+39||Math.abs(b.cz+6052)>r+33||
      !domainCourt(b.region.at(26055,-6051)))return
  }
  g.save()
  g.transform(step,0,0,step,x-(s?.x??0),z-(s?.z??0))
  function fill(loop,tone){
    g.fillStyle=tone
    g.beginPath()
    g.moveTo(loop[0],loop[1])
    for(let j=2;j<loop.length;j+=2)g.lineTo(loop[j],loop[j+1])
    g.closePath()
    g.fill()
  }
  fill(apron,ink.tar)
  // R8 uses the measured paving palette at the worn entrance and
  // the pale island. Keep the standard paving class in the atlas.
  fill(entry,s?'#00cf00':'rgb(8,200,243)')
  fill(domainIsland,s?'#00cf00':'rgb(8,211,243)')
  for(const q of edge)fill(q,ink.tar)
  for(const q of [walk,porch,edging])fill(q,s?'#00cf00':ink.concrete)
  g.setLineDash([])
  g.lineCap='butt'
  g.lineWidth=1.24
  g.strokeStyle=ink.roadWhite
  g.beginPath()
  for(const [x,z,u,v] of paint){g.moveTo(x,z);g.lineTo(u,v)}
  g.stroke()
  g.restore()
}
