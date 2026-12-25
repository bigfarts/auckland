// A house-class outline with a photographed display frontage. Keep
// the paving tied to the same survey as the doors. See display-court.md.
import {displayFrontage} from './architecture-street-cladding.js'
import {groundAt} from './streetscape-height.js'

// x,z at the first corner of edge 9. U to the right, D out to the road.
const id=4075724,tx=13.9/Math.hypot(13.9,10),tz=-10/Math.hypot(13.9,10)
const at=(u,d)=>[16876+u*tx-d*tz,4439+u*tz+d*tx]
const left=3.31,right=15.46,depth=3.02
const court={
  stalls:[],
  pads:[
    // The light concrete turns at both ends. Underlap the tagged
    // sidewalk so the 60 m paving tiles cannot leave a strip of lawn.
    {points:[at(-.87,.63),at(0,.63),at(0,-.11),at(17.1,-.11),at(17.1,.4),
      at(18.77,.4),at(18.77,5.18),at(-.87,5.18)]},
    {sealed:true,points:[at(left,-.12),at(right,-.12),at(right,depth),at(left,depth)]}
  ]
}
export function displayCourt(r){
  if(r[0]===id&&displayFrontage(r))return court
}

// The concrete upstand rises from a short taper by the ramp, then
// follows the falling grade. Its top remains a walkable low step.
export function displayLip(b){
  if(b.level===2||!b.covers(16880,4429))return
  const m=[...b.region.houses(16880,4429,4)].find(q=>q.id===id)
  if(!m||!displayCourt(m.r))return
  const steps=b.gardenSteps??=[]
  function end(u){
    const [x,z]=at(u,depth)
    const y=groundAt(b,x,z)+.132
    const h=.091*Math.min(1,(u-left)/.41,(right-u)/.28)+.012
    const point=(d,r)=>[x-d*tz,y+r,z+d*tx]
    return [point(-.068,-.083),point(-.063,h),point(.045,h),
      point(.068,h-.023),point(.068,-.083)]
  }
  const n=b.level?12:23
  let a=end(left)
  b.face('kerb',0xaaa797,a[4],a[3],a[1],a[0])
  b.face('kerb',0xaaa797,a[3],a[2],a[1])
  for(let i=1;i<=n;i++){
    const u=left+(right-left)*i/n,c=end(u)
    for(let j=0;j<4;j++){
      const tint=j===0||j===3?0xa6a18f:j===1?0xd3cebb:0xbfbba9
      b.face('kerb',tint,a[j],a[j+1],c[j+1],c[j])
    }
    const [x,z]=at(u-(right-left)*.5/n,depth-.061)
    steps.push({x,z,tx:-tz,tz:tx,half:(right-left)*.5/n,steps:[.124,(a[1][1]+c[1][1])*.5]})
    a=c
  }
  b.face('kerb',0xaaa797,a[0],a[1],a[3],a[4])
  b.face('kerb',0xaaa797,a[1],a[2],a[3])
}
