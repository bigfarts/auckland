// The earlier connected outline includes a garden which is now open.
// Keep Quail's stepped roofs, the village pavilion and its open terraces
// separate at walking height. See scripts/auckland/kowhai.md.
import {apartmentSite} from './architecture-apartment-site.js'
import {main} from './architecture-northbridge-plan.js'
import {nearSegment,within} from './world-math.js'

const centre=[-25.28,18.16],az=Math.atan2(-15.08,10.54)
const c=Math.cos(az),s=Math.sin(az)
const local=([x,z])=>[centre[0]+x*c-z*s,centre[1]+x*s+z*c]
export const axis=[...main.point(centre),main.axis[2]+az]
const [x,z,a]=axis,C=Math.cos(a),S=Math.sin(a)
export const kowhaiPoint=([u,v])=>[x+u*C-v*S,z+u*S+v*C]
export const leafCoords=(X,Z)=>[(X-x)*C+(Z-z)*S,(Z-z)*C-(X-x)*S]
export const floor=25.292
export const kowhaiID=-1105388757
export const quailID=-614927766

// The two open groups follow the path through opposite glazed walls.
// Stations along the leaf are in metres, increasing toward Quail.
export const shell=[[-7.28,-.89],[-7.28,.84],[-5.67,2.81],[-3.33,4.202],
  [3.33,4.202],[5.64,3.04],[7.63,.94],[7.63,-.89],[6.18,-2.44],
  [3.33,-4.168],[-3.33,-4.168],[-5.85,-2.92]]
export const gaps=[[3,3.33,5.55],[8,.719,2.849]]
export const roofEdge=(x,side)=>side*(Math.sqrt(Math.max(0,10.523**2-(x-.259)**2))-4.935)+.057
export const tip=Math.sqrt(10.523**2-4.935**2)
export const roofHeight=(x,z)=>28.785+.00399*x+.00421*z-.00604*x*x-.01559*z*z-.00034*x*z
const face=shell.flat()
const edges=[]
for(const [i,[u,v]] of shell.entries()){
  const [a,b]=shell[(i+1)%shell.length],w=Math.hypot(a-u,b-v)
  const at=t=>[u+(a-u)*t/w,v+(b-v)*t/w]
  const gap=gaps.find(q=>q[0]===i)
  if(gap)edges.push([u,v,...at(gap[1])],[...at(gap[2]),a,b])
  else edges.push([u,v,a,b])
}
const roof=[]
for(const side of [1,-1]){
  for(let i=0;i<18;i++){
    const t=.259+tip*side*(i/9-1)
    roof.push(local([t,roofEdge(t,side)]))
  }
}
export const quail=[[-51.64,-6.77],[-51.64,-4.44],[-54.91,-4.44],[-54.91,-2.71],
  [-51.64,-2.71],[-51.64,-.34],[-39.91,-.34],[-39.91,1.52],[-31.03,1.52],
  [-31.03,2.04],[-18.91,2.04],[-18.91,-4.53],[-31.03,-4.53],[-31.03,-5.86],
  [-39.91,-5.86],[-39.91,-6.77]]
const rect=(x,z,r,d)=>[[x,z],[x,d],[r,d],[r,z]]
const garden=[[-10.52,-.86],[-10.38,2.65],[-8.36,6.2],[-5.89,8.48],[-3.12,9.7],
  [.11,10.19],[3.09,9.87],[6.05,8.44],[8.48,6.22],[10.1,3.35],[10.41,.3],
  [10.1,-2.91],[8.84,-5.91],[6.4,-8.43],[3.45,-10.14],[.22,-10.38],
  [-2.7,-9.98],[-5.41,-8.75],[-7.78,-6.93],[-9.54,-4.14]]

// Connect both thresholds to the raised surface of the walk. The second
// landMesh band carries paving at +132 mm. The intermediate ring keeps
// the slab above that band where the terrain rises close to the doors.
const levels=[25.099,25.151,25.108,25.076,25.04,24.958,24.948,24.995,24.994,
  24.96,24.999,25.001,25.003,24.96,24.964,25.025,25.053,25.079,25.072,25.068]
export const rim=garden.map(([u,v],i)=>[u,levels[i]+.132,v])
export const terrace=[]
const inner=[0,1,2,3,3,3.5,4,4,5,6,6,7,8,9,9,9.5,10,10,11,11].map(t=>{
  const i=Math.floor(t),[x,z]=shell[i],[u,v]=shell[(i+1)%shell.length]
  return [x+(u-x)*(t-i),floor,z+(v-z)*(t-i)]
})
const shoulder=inner.map(([u,,z],i)=>{
  const [r,y,d]=rim[i]
  const f=i<=3?.61:.51
  const h=i<=3?25.29:i<=8?25.257:floor+(y-floor)*f
  return [u+(r-u)*f,h,z+(d-z)*f]
})
for(const [core,edge] of [[inner,shoulder],[shoulder,rim]])for(const [i,r] of edge.entries()){
  const j=(i+1)%rim.length,a=core[i],d=core[j]
  terrace.push([a,r,edge[j]])
  if(a[0]!==d[0]||a[2]!==d[2])terrace.push([a,edge[j],d])
}

export function terraceLevel(u,v){
  for(const [[x,y,z],[a,b,d],[p,q,r]] of terrace){
    const h=(z-d)*(p-x)+(a-x)*(r-z)
    const m=((r-z)*(u-x)+(x-p)*(v-z))/h,n=((z-d)*(u-x)+(a-x)*(v-z))/h
    if(m>=-1e-8&&n>=-1e-8&&m+n<=1.00000001)return y+(b-y)*m+(q-y)*n
  }
}

export const gardens=apartmentSite({
  i:0,j:-6,axis:main.axis,stamp:592724568,counts:[75868,100380],
  routes:[[1132349748,1000322636],[1353277267,1873932108],[1353277268,63782884],
    [1353308211,1629698967],[1486420960,3237441673],[1486420961,3595713314]],
  former:[
    [3881975,2523935812,3893252909,1784265705,[62475,468,3586811329]],
    [-1386946267,738017913,3719092769,[74310,60,3034162290]],
    [-1386950341,1949688031,3589244136,[74370,71,65935160]]
  ],
  units:[
    {id:quailID,name:'Quail',base:24.81,eave:30.13,peak:32.77,tone:0xe2e0d6,levels:2,trace:quail,
      tiers:[[32.77,rect(-51.64,-6.77,-39.91,-.34)],[32.75,rect(-39.91,-5.86,-31.03,1.52)]],
      walks:[rect(-50.64,-.46,-47.93,2.42),rect(-39.94,1.46,-18.83,3.18),rect(-23.76,2,-21.88,4.47)]},
    {id:kowhaiID,name:'Kowhai Pavilion',kind:7,base:floor,eave:28.26,peak:28.846,
      tone:0x925f42,levels:1,trace:shell.map(local),tiers:[[28.846,roof]],walks:[garden.map(local)]}
  ]
})

export function kowhaiOpen(m,X,Z,r){
  if(m.id!==kowhaiID||!gardens.unit(m.r))return false
  const [u,v]=leafCoords(X,Z)
  return edges.every(e=>nearSegment(u,v,...e)>(r+.061)**2)
}

export function kowhaiFloor(X,Z,world){
  if(Math.abs(X-x)>10.84||Math.abs(Z-z)>10.84)return
  const [u,v]=leafCoords(X,Z)
  if(!world?.at?.(X,Z)?.b?.some(q=>q[0]===kowhaiID&&gardens.unit(q)))return
  return within(face,u,v)?floor:terraceLevel(u,v)
}
