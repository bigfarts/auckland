// Auckland 2024 laser sections and orthophoto control. See the measurement
// notes in scripts/auckland/monuments.md. Y is the pavement datum in the
// viewer, including the local curb correction. Radii are half-widths to
// the flats, not circumradii. The terraces and collisions share this plan.
export const threeLamps={kind:'lamps',x:-503.947,z:-1032.046,y:53.966,yaw:-.016,top:10.93,
  steps:[],foot:.196,reach:1.097,lens:8.574}
export const monumentSites=[
  threeLamps,
  {kind:'beacon',x:1454.69,z:-1501.13,y:3.058,yaw:-.327,top:5.87,
    sides:8,steps:[[1.747,.157],[1.411,.311],[1.071,.465],[.728,.619]],foot:.463},
  {kind:'howick',x:15777.72,z:4248.94,y:78.965,yaw:.347,top:6.04,
    apron:3.76,steps:[[1.745,.161],[1.387,.359],[1.027,.555],[.704,.745]],foot:.565},
  {kind:'manurewa',x:12638.02,z:18460.03,y:35.721,yaw:-.281,top:4.78,
    steps:[],foot:1.252},
  {kind:'clevedon',x:25210.13,z:15865.05,y:10.222,yaw:.032,top:5.34,
    steps:[],foot:1.29,from:-.318,to:.649,tablet:{u:.17,v:-3.432,w:.587,d:.318}},
  {kind:'drury',x:17530.35,z:27634.77,y:12.997,yaw:.191,top:3.602,
    steps:[[1.238,.153]],foot:.769},
  {kind:'waiuku',x:-2490.96,z:44212.36,y:17.428,yaw:.358,top:5.775,
    steps:[[1.523,.325],[1.19,.598],[.855,.861]],foot:.56}
]
const cells=new Map()
const key=(i,j)=>i*65536+j
for(const site of monumentSites){
  site.c=Math.cos(site.yaw)
  site.s=Math.sin(site.yaw)
  const cell=key(Math.floor(site.x/1200),Math.floor(site.z/1200))
  if(!cells.has(cell))cells.set(cell,[])
  cells.get(cell).push(site)
}
export const monumentSheet=(i,j)=>cells.get(key(i,j))
export const monumentPoint=({x,y,z,c,s},u,h,v)=>[x+c*u+s*v,y+h,z-s*u+c*v]

export const hangingLamps=[0,1,2].map(i=>{
  const angle=threeLamps.yaw+i*2*Math.PI/3
  return [threeLamps.x+threeLamps.reach*Math.sin(angle),threeLamps.z+threeLamps.reach*Math.cos(angle),angle]
})

// All footprints lie inside their own 1.2 km sheets. The single
// lookup is independent of whether a detail worker has finished yet.
function at(x,z){
  const sites=monumentSheet(Math.floor(x/1200),Math.floor(z/1200))
  if(sites)for(const site of sites)
    if(Math.abs(x-site.x)<5&&Math.abs(z-site.z)<5)return site
}
export const apronRise=(site,r)=>-.024*Math.max(0,r-site.steps[0][0])
export function monumentFloor(x,z){
  const m=at(x,z)
  if(!m?.steps.length)return
  const u=Math.abs((x-m.x)*m.c-(z-m.z)*m.s),v=Math.abs((x-m.x)*m.s+(z-m.z)*m.c)
  const r=m.sides===8?Math.max(u,v,(u+v)*Math.SQRT1_2):Math.max(u,v)
  for(let i=m.steps.length-1;i>=0;i--)
    if(r<=m.steps[i][0])return m.y+m.steps[i][1]
  if(r<=m.apron)return m.y+apronRise(m,r)
}

function inside(u,v,w,d,r){
  return Math.hypot(Math.max(0,Math.abs(u)-w),Math.max(0,Math.abs(v)-d))<=r
}
export function monumentBlocked(x,z,r=.22){
  const m=at(x,z)
  if(!m)return false
  const u=(x-m.x)*m.c-(z-m.z)*m.s,v=(x-m.x)*m.s+(z-m.z)*m.c
  if(m.tablet){
    const t=m.tablet
    return Math.hypot(u,v-Math.min(m.to,Math.max(m.from,v)))<=r+m.foot||
      inside(u-t.u,v-t.v,t.w,t.d,r)
  }
  return inside(u,v,m.foot,m.foot,r)
}
