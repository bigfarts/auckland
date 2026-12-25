// The wall at Lloyd Elsmore Park is separate from the blue pitch
// shelters. The two flights reach the grass behind the charcoal top.
import {teamAreas,eastPitch,westPitch} from './streetscape-team-areas.js'
import {placeHockeyGoals} from './streetscape-hockey.js'
import {publicFlight} from './streetscape-public-steps.js'

// Surface edge, height at the coping and mitre offset, along the sideline.
// V is negative behind this pitch. A shared cross section at each bend
// closes both faces of the sloping returns without overlapping panels.
const corners=[
  [-15.53,-36.12,12.08,.105],[-13.72,-38.08,13.45,.059],
  [13.54,-38.03,13.45,-.059],[15.38,-36.12,12.08,-.105]
]
const tones=[0x747578,0xdad8cd,0x383a40,0x2a2d31]
function boards(b){
  const id=b.level===2?'far':'paint'
  const sections=corners.map(([u,v,y,m],i)=>{
    const edge=i===0||i===3
    return [10.03,edge?10.48:11.41,y-1.13,y-.044,y].map(h=>
      [[u+m,h,v+(edge?.098:.143)],[u-m,h,v-(edge?.098:.143)]])
  })
  for(let j=1;j<sections.length;j++){
    const a=sections[j-1],d=sections[j]
    for(let i=0;i<tones.length;i++){
      const col=tones[i],k=i+1
      b.face(id,col,a[i][0],d[i][0],d[k][0],a[k][0])
      b.face(id,col,d[i][1],a[i][1],a[k][1],d[k][1])
      if(j===1)b.face(id,col,a[i][1],a[i][0],a[k][0],a[k][1])
      if(j===3)b.face(id,col,d[i][0],d[i][1],d[k][1],d[k][0])
    }
    b.face(id,0x55575b,a[4][0],d[4][0],d[4][1],a[4][1])
    const [u,v]=corners[j-1],[x,z]=corners[j]
    b.hit((u+x)*.5,(v+z)*.5,Math.hypot(x-u,z-v),.29,Math.atan2(v-z,x-u))
  }
}

const goals=[[-15.15,45.72,-1,12.96,1.15],[15.51,45.4,1,12.86,1.18]].map(([u,v,d,h,w])=>{
  const [,x,z,c,s]=westPitch
  return [x+c*u-s*v,z+s*u+c*v,c*d,s*d,h,w]
})

export function teamBank(b){
  const r=b.size*.5
  if(Math.abs(b.cx-13332)>r+90||Math.abs(b.cz-5811)>r+68||
    !teamAreas(b.region.at(13350,5800)))return
  placeHockeyGoals(b,goals)
  const [,X,Z,c,s]=eastPitch
  if(b.covers(X+38*s,Z-38*c))b.at(X,.132,Z,Math.atan2(-s,c),()=>boards(b))
  if(b.level===2)return
  // Reconcile the low end with the smoothed grade under the first
  // tread. Use the public walking index for every finished level.
  const steps=(u,v,run,trim,low,rise)=>{
    const x=X+c*u+s*v,z=Z+s*u-c*v
    publicFlight(b,{x,z,tx:s,tz:-c,half:.795,n:7,run,trim,low:low+.132,rise,rail:0})
  }
  steps(-16.65,35.68,3.33,.2,10.878,.181)
  steps(16.39,35.54,3.52,0,10.872,.164)
}
