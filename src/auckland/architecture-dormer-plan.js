// Only a complete, unchanged roof can carry a registered projection.
// Use the same footprint and pitch guard as the rooftop solar survey.
import {dormerPages} from './architecture-dormer-data.js'
import {solarStamp,solarPage,roofArrays} from './architecture-solar.js'
import {pathBounds} from './world-math.js'

function survey(s){
  return dormerPages[s.x/1200+'_'+s.z/1200]
}

// Centres use centimetres from the lowest x and z of the original ring.
// The axis runs from the outer face up the parent roof to the valley tip.
// Both slopes are percentages. Elevations use the building datum.
export function dormerPlans({s,r}){
  if(!s||!r[12]?.length)return
  const row=survey(s)?.find(q=>q[0]===r[0])
  if(!row||r[9]||r[10]?.length||r[11]?.length||row[1]!==solarStamp(r)||
     roofArrays(solarPage(s.x,s.z),r))return
  const {a,b}=pathBounds(r[1],.1,s.x,s.z)
  return row[2].map(([u,v,t,w,g,h,slope,y])=>{
    const x=a+.01*u,z=b+.01*v,peak=.1*r[2]+.01*g,base=.1*r[2]+.01*y
    const angle=t*Math.PI/720,c=Math.cos(angle),d=Math.sin(angle)
    const half=.01*w,pitch=.01*h,grade=.01*slope
    const eave=peak-half*pitch,tip=(peak-base)/grade,tail=(eave-base)/grade
    const pt=(i,j)=>[x-d*i+c*j,z+c*i+d*j]
    const ring=[pt(-half,0),pt(-half,tail),pt(0,tip),pt(half,tail),pt(half,0)]
    return {x,z,c,d,half,pitch,grade,base,peak,eave,tip,tail,ring}
  })
}

// The measured edge includes a short roof overhang. The wall stands
// slightly uphill. An older packed eave can have a flat strip under the
// overhang even when the actual wall and both valleys seat on the pitch.
export const dormerOverhang=.153
export function dormerWall(q,height){
  const {ring,base,grade}=q
  const set=([x,z])=>[x+q.c*dormerOverhang,z+q.d*dormerOverhang]
  const [x,z]=set([q.x,q.z]),y=base+dormerOverhang*grade
  const [left,a,tip,b,right]=ring
  for(const p of [left,right,[q.x,q.z]]){
    const h=height(...p)
    if(!(h>=base-.075&&h<=y+.075))return
  }
  const wall={...q,x,z,base:y,ring:[set(left),a,tip,b,set(right)]}
  if(supportedDormer(wall,height,.075))return wall
}

// Keep the projection entirely on a single parent plane. Check the
// actual surface again when a coarser, quantised skyline is available.
export function supportedDormer(q,height,tolerance=.033){
  const {x,z,c,d,grade,base,ring}=q
  const on=(u,v)=>Math.abs(height(u,v)-base-grade*((u-x)*c+(v-z)*d))<tolerance
  if(!on(x,z))return false
  for(let i=0;i<ring.length;i++){
    const [a,b]=ring[i],[u,v]=ring[(i+1)%ring.length]
    if(!on(a,b)||!on(.5*(a+u),.5*(b+v)))return false
  }
  return true
}

// A guessed stack may not pass through a surveyed valley or cheek.
export function nearDormer(group,x,z){
  return group?.some(q=>{
    const run=(x-q.x)*q.c+(z-q.z)*q.d
    const across=Math.abs((z-q.z)*q.c-(x-q.x)*q.d)
    return across<q.half+.71&&run>-.71&&run<q.tip+.71
  })
}

export function packedDormers(s){
  const rows=survey(s)
  if(!rows)return
  const list=[]
  for(const [id] of rows){
    const r=s.b.find(q=>q[0]===id)
    if(!r)continue
    const plans=dormerPlans({s,r})
    if(!plans)continue
    const {x,z}=pathBounds(r[1],.1,s.x,s.z)
    const i=Math.floor(x/60),j=Math.floor(z/60)
    for(const dormer of plans)list.push({dormer,i,j})
  }
  return list
}
