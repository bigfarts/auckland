import {enclosure,plantingGrade} from './maungakiekie-garden.js'
import {atSummitRoad,loopGrade,roadWall} from './maungakiekie-road.js'

// Maungakiekie memorial terrace, measured in the rectified BA32 4406/07
// aerials and Auckland 2024 laser returns. The protected historic terrace
// sits above the bare-earth model. Both entrance stairs turn at a landing.
const a=.05718,c=Math.cos(a),s=Math.sin(a)
export const obeliskSite={x:2875.642,z:4876.434,yaw:Math.PI-a,top:182.355}
// Keep the origin of the measured terrace. Fitting the four vertical
// faces independently locates the shaft slightly south-west of it.
const {x:x0,z:z0,top}=obeliskSite
const shaftAngle=.0664
export const shaftSite={x:2875.487,z:4876.785,yaw:Math.PI-shaftAngle,top}
export const shaftRadius=y=>1.283-(y-7)*.01962
const cosine=Math.cos(shaftAngle),sine=Math.sin(shaftAngle)
export const monumentPoint=(u,v)=>[x0+u*c-v*s,z0+u*s+v*c]
const local=(x,z)=>[(x-x0)*c+(z-z0)*s,(z-z0)*c-(x-x0)*s]
export const summitSite=atSummitRoad
export const summitWay=id=>id===188726508||id===188726509||id===658989129||id===658989130

// Geometry and walking surfaces use exactly the same treads and margins.
export const flights=[],terrace=[],parapets=[]
export const grave=[-3.201,-13.454,3.201,-8.116]
const wall=(p,q,w=.75,y=top+.718,h=y)=>{
  const du=q[0]-p[0],dv=q[1]-p[1],len=Math.hypot(du,dv)
  parapets.push({p,q,w,y,h,len,tx:du/len,tz:dv/len})
}
const pane=(p,q,r,t,y=top,stair=false)=>{
  const points=[p,q,r,t]
  const u=points.map(p=>p[0]),v=points.map(p=>p[1])
  terrace.push({points,y,stair,left:Math.min(...u),right:Math.max(...u),
    near:Math.min(...v),far:Math.max(...v)})
}
const pad=(left,near,right,far,y)=>
  pane([left,near],[left,far],[right,far],[right,near],y)

pad(-7.06,-18.347,7.06,-16.248)
pad(-7.524,-16.248,7.524,-3.802)
pad(-6.305,-3.802,6.305,4.585)
wall([-8.126,-18.747],[10.713,-18.747],.833,top+.779)
for(const sign of [-1,1]){
  wall([sign*7.901,-16.21],[sign*7.901,-3.928],.868)
  wall([sign*7.994,-3.921],[sign*6.439,-3.921],1.179,top+.953)
  wall([sign*6.635,-3.921],[sign*6.635,4.585],.761,top+.659)
}
for(let j=0;j<24;j++){
  const arc=(i,r)=>[r*Math.sin(i*Math.PI/24),4.585+r*Math.cos(i*Math.PI/24)]
  const p=arc(j-12,6.305),q=arc(j-11,6.305)
  const mid=[(p[0]+q[0])*.5,(p[1]+q[1])*.5]
  pane([0,4.585],p,mid,q)
  wall(arc(j-12,6.635),arc(j-11,6.635),.758,top+.647)
}

function flight(n,low,high,edge){
  const steps=Array.from({length:n+1},(_,i)=>edge(i/n))
  flights.push(steps)
  for(let j=0;j<n;j++){
    const [p,q]=steps[j],[r,t]=steps[j+1]
    pane(p,q,t,r,low+(high-low)*(j+1)/n,true)
  }
}
const leftLanding=181.672,rightLanding=181.755
const curve=(t,d)=>{
  const angle=.508*(1-t),r=10.647+d
  return [-9.409-10.647+r*Math.cos(angle),-20.097-r*Math.sin(angle)]
}
flight(16,179.364,leftLanding,t=>[curve(t,-.98),curve(t,.98)])
for(let i=0;i<8;i++)for(const side of [-1,1]){
  const h=i/8*2.308+180.191
  wall(curve(i/8,side*1.303),curve((i+1)/8,side*1.303),.663,h,h+2.308/8)
}
pad(-10.389,-20.097,-8.429,-16.248,leftLanding)
wall([-10.718,-20.109],[-10.718,-15.991],.682,leftLanding+.874)
wall([-8.101,-20.109],[-8.101,-18.699],.699,leftLanding+.933)
wall([-10.675,-15.918],[-7.458,-15.918],.715,leftLanding+.887,top+.888)

flight(13,179.804,rightLanding,t=>[[8.436,-11.062-t*4.51],[10.365,-11.062-t*4.51]])
pad(8.436,-18.347,10.365,-15.572,rightLanding)
wall([8.137,-11.026],[8.137,-16.031],.683,top+.671)
wall([10.707,-11.051],[10.707,-15.572],.702,180.673,rightLanding+.876)
wall([10.707,-15.572],[10.707,-18.837],.702,rightLanding+.876)
for(const sign of [-1,1]){
  const u=sign<0?8.429:8.436
  const t=sign<0?leftLanding:rightLanding
  flight(sign<0?5:4,t,top,f=>[[sign*(u+(7.06-u)*f),-18.347],[sign*(u+(7.06-u)*f),-16.248]])
}
wall([7.461,-15.913],[8.414,-15.913],.704,top+.847)

function inside(q,u,v){
  if(u<q.left-1e-6||u>q.right+1e-6||v<q.near-1e-6||v>q.far+1e-6)return false
  // Convex faces, including the fan at the back of the monument.
  let signs=0
  for(let j=0;j<4;j++){
    const a=q.points[j],b=q.points[(j+1)%4]
    const side=(u-a[0])*(b[1]-a[1])-(v-a[1])*(b[0]-a[0])
    if(side>1e-6)signs|=1
    if(side< -1e-6)signs|=2
    if(signs===3)return false
  }
  return true
}
export function summitFloor(x,z){
  if(x<2864||x>2888||z<4849||z>4888)return null
  const [u,v]=local(x,z)
  for(const q of terrace)if(inside(q,u,v))return q.y
  return null
}
export function summitWall(x,z,r){
  if(atSummitRoad(x,z)&&roadWall(x,z,r))return true
  if(x<2863-r||x>2889+r||z<4848-r||z>4889+r)return false
  if((x-enclosure.x)**2+(z-enclosure.z)**2<(enclosure.r+.036+r)**2)return true
  const [u,v]=local(x,z)
  const dx=x-shaftSite.x,dz=z-shaftSite.z
  const side=Math.abs(dx*cosine+dz*sine),end=Math.abs(dz*cosine-dx*sine)
  if(side<2.84+r&&end<2.84+r)return true
  // The braces project diagonally through the corners of the plinth.
  if(Math.abs(side-end)*Math.SQRT1_2<.839+r&&(side+end)*Math.SQRT1_2<4.165+r)return true
  if(Math.abs(u)<.53+r&&(Math.abs(v+6.394)<.453+r||Math.abs(v-10.053)<.453+r))return true
  if(Math.abs(v-.033)<.502+r&&Math.abs(Math.abs(u)-5.75)<.45+r)return true
  const [l,n,w,f]=grave
  if(u>l-r&&u<w+r&&v>n-r&&v<f+r)return true
  for(const {p,w,len,tx,tz} of parapets){
    const a=u-p[0],b=v-p[1],t=a*tx+b*tz
    if(t>=-r&&t<=len+r&&Math.abs(a*tz-b*tx)<w*.5+r)return true
  }
  return false
}

// Flatten the two small asphalt aprons where the laser ground model
// interpolates part of the first step. Leave the walking band and the
// adjacent uphill approach at their surveyed levels outside the blend.
const sat=t=>Math.min(1,Math.max(0,t))
export function summitGrade(x,z,raw){
  raw=loopGrade(x,z,plantingGrade(x,z,raw))
  if(x<2860||x>2892||z<4844||z>4871)return raw
  const [u,v]=local(x,z)
  const east=u>0,du=u-(east?9.401:-10.753),dv=v-(east?-11.062:-25.277)
  const along=east?dv:.486*du+.874*dv
  const across=east?du:.874*du-.486*dv
  const w=sat((3.27-Math.abs(along))*.66)*sat((3.21-Math.abs(across))*.61)
  // Stop the western asphalt apron before the rise to the planting.
  const shoulder=east?1:sat(2869-x)
  return raw+((east?179.672:179.232)-raw)*w*shoulder
}
