// Auckland 2024 laser sections and orthophoto control. See the measurement
// notes in scripts/auckland/monuments.md. Y is the pavement datum in the
// viewer, including the local curb correction. Radii are half-widths to
// the flats, not circumradii. The terraces and collisions share this plan.
export const northcoteID=-1347029538
export const threeLamps={kind:'lamps',x:-503.947,z:-1032.046,y:53.966,yaw:-.016,top:10.93,
  steps:[],foot:.196,reach:1.097,lens:8.574}
// Local u along the wall, v towards the public approach. Onehunga's
// passage axes are oblique to its front face. A cross section centred
// on a at depth v is therefore drawn at u = a - shear * v.
// Openings are [centre, half width, spring, rise]. Low returns are
// [centre, depth offset, half width, half length, coping height].
export const parkArches=[
  {kind:'onehunga',x:2492.89,z:6829.54,y:48.882,yaw:-1.743,top:5.037,reach:12,
    steps:[],depth:1.929,shear:.695,eave:4.438,wing:3.297,
    arches:[[-6.095,1.104,1.973,.591],[0,2.445,2.104,1.585],[6.095,1.104,2.074,.557]],
    piers:[[-9.072,-7.199],[-4.991,-2.445],[2.445,4.991],[7.199,9.072]],
    returns:[[-3.572,2.247,.881,.395,.472]],bollards:[[-1.013,1.847],[1.031,1.847]]},
  {kind:'epsom',x:2217.225,z:3215.406,y:78.819,yaw:2.125,top:3.376,reach:6,
    steps:[],depth:1.222,shear:0,eave:3.169,apronWalk:5.642,
    arches:[[0,1.052,1.347,.967]],piers:[[-2.908,-1.052],[1.052,2.908]],
    lights:[[-2.407,2.236,.323,.316],[2.407,2.236,.323,.316]],
    returns:[[-1.274,2.225,.192,1.081,.438],[1.274,2.225,.192,1.081,.472]]}
]
// The Albert Park group shares one 60 m owner. Each surveyed object
// has its own oriented footing inside it. x and z are independent of
// the mast's slight lean towards the north at its two yardarms.
// slab is the top of the pad relative to the existing object datum.
// Keep it above the 132 mm grass surface even on the uphill end.
function fixture(x,z,y,yaw,top,w,d,slab){
  return {x,z,y,c:Math.cos(yaw),s:Math.sin(yaw),yaw,top,w,d,slab}
}
export const artillery={
  kind:'artillery',x:1594.414,z:-723.337,y:47.53,yaw:.058,top:25.64,steps:[],foot:.224,reach:18,
  fountain:fixture(1609.64,-720.16,47.972,.561,3.568,1.283,1.368,.205),
  carriages:[fixture(1582.56,-722.08,47.121,-2.089,2.302,.808,2.359,.239),
    fixture(1605.739,-726.914,47.752,2.476,2.302,.808,2.359,.171)]
}
export const monumentSites=[
  artillery,
  threeLamps,...parkArches,
  {kind:'nixon',x:8271.55,z:10517.64,y:23.524,yaw:2.808,top:12.642,
    steps:[[2.182,.334],[1.774,.672],[1.368,1.009]],foot:.945,
    marker:[0,2.221,.338,.475]},
  {kind:'northcote',x:-486.985,z:-5093.051,y:30.174,yaw:.7463,top:5.851,
    steps:[],foot:2.167,depth:2.786,wall:.437,door:.924,apse:1.448,reach:11,
    // 2024 returns show level paving under the colonnade, where the
    // gridded terrain drops away early on the Lake Road side.
    apronCorners:[[2.729,-.112,.106],[5.551,-.112,.106],[5.551,-.643,2.04],[2.729,-.29,2.04]],
    edges:[[5.619,-1.34,.076,1.446],[6.984,-4.507,.076,1.721],[6.301,-2.74,.759,.076]],
    posts:[1.879,2.672,6.048,6.829],rows:[-3.154,-5.928],post:.271,
    // Marble landing, outer thresholds and the extra tread towards Lake Road.
    // Each entry is [centre u, centre v, half width, half depth, height].
    pads:[[0,0,2.167,2.786,0],[0,2.893,1.118,.107,0],[-2.303,0,.136,1.118,0],
      [2.303,0,.136,1.118,0],[2.584,0,.145,1.118,-.112],
      [.542,-4.507,6.53,1.721,-.035],[4.14,-1.34,1.411,1.446,-.112],
      [2.448,-1.952,.281,.834,-.112]]},
  {kind:'waikumete',x:-8563,z:4890.47,y:23.891,yaw:.065,top:8.212,
    steps:[],foot:2.425,reach:7,inner:4.962,outer:6.177,arc:1.218},
  {kind:'warkworth',x:-6774.81,z:-50651.29,y:32.341,yaw:.235,top:5.391,
    steps:[],foot:1.248},
  {kind:'portAlbert',x:-24105.26,z:-64490.414,y:24.571,yaw:.115,top:3.247,
    steps:[],foot:1.233},
  {kind:'wellsford',x:-19301.28,z:-62386.4,y:80.741,yaw:.908,top:2.134,
    steps:[],foot:.575,reach:11,span:2.992,fall:.167,wing:.187,
    // [along the gate, setback, coping elevation]. The wall tops follow
    // different curves on each side of the entrance to the library.
    walls:[
      [[-3.39,-.366,.613],[-4.98,-1.79,.671],[-6.35,-2.81,.72],[-7.7,-3.56,.761],[-9.35,-4.46,.803]],
      [[3.39,-.341,.427],[4.81,-1.43,.348],[6.23,-2.54,.267],[7.95,-3.51,.186],[9.55,-3.9,.116]]
    ]},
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
    if(Math.max(Math.abs(x-site.x),Math.abs(z-site.z))<(site.reach??5))return site
}
export const apronRise=(site,r)=>-.024*Math.max(0,r-site.steps[0][0])
export function monumentFloor(x,z){
  const m=at(x,z)
  if(m?.pads){
    const u=(x-m.x)*m.c-(z-m.z)*m.s,v=(x-m.x)*m.s+(z-m.z)*m.c
    for(const [a,b,w,d,h] of m.pads)
      if(Math.abs(u-a)<=w&&Math.abs(v-b)<=d)return m.y+h
    // Same two triangles as the sloped approach, cut along B-D.
    const [a,b,c,d]=m.apronCorners
    const s=(u-a[0])/(b[0]-a[0]),t=(v-a[2])/(d[2]-a[2])
    if(s>=0&&s<=1&&t>=0&&t<=1)
      return m.y+a[1]+t*(d[1]-a[1])+Math.max(0,s+t-1)*(c[1]-d[1])
  }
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
// Opening the shelter to pedestrians must not let the sign placer move
// a kerbside mast into a doorway or one of the freestanding columns.
export function coveredMonument(x,z,margin){
  const m=at(x,z)
  if(m?.arches){
    const u=(x-m.x)*m.c-(z-m.z)*m.s,v=(x-m.x)*m.s+(z-m.z)*m.c
    // Protect the full approach to the kerbside pavement as well as
    // the enclosed passage when a junction moves a name blade.
    if(m.apronWalk&&Math.abs(u)<1.25+margin&&v>m.depth&&v<m.apronWalk+margin)return true
    return Math.abs(u+m.shear*v)<=m.piers.at(-1)[1]+margin&&Math.abs(v)<m.depth+margin||
      monumentBlocked(x,z,margin)
  }
  if(!m?.pads)return false
  const u=(x-m.x)*m.c-(z-m.z)*m.s,v=(x-m.x)*m.s+(z-m.z)*m.c
  const [a,,e]=m.apronCorners
  return u>=a[0]-margin&&u<=e[0]+margin&&v>=a[2]-margin&&v<=e[2]+margin||
    m.pads.some(([x,z,w,d])=>inside(u-x,v-z,w,d,margin))||monumentBlocked(x,z,margin)
}
export function monumentBlocked(x,z,r=.22){
  const m=at(x,z)
  if(!m)return false
  const u=(x-m.x)*m.c-(z-m.z)*m.s,v=(x-m.x)*m.s+(z-m.z)*m.c
  if(m.arches){
    // Project onto the nearest edge of a sheared pier. The walking
    // radius is a true distance, including at the acute corners.
    const {shear:s,depth}=m
    function wall(a,b,w,d){
      const p=u-a+s*v,t=v-b
      const edge=Math.max(0,Math.abs(p)-w)*Math.sign(p)
      const q=Math.min(d,Math.max(-d,t-s*edge/(1+s*s)))
      return Math.hypot(Math.max(0,Math.abs(p+s*(q-t))-w),t-q)<=r
    }
    for(const [a,b] of m.piers)if(wall((a+b)*.5,0,(b-a)*.5,depth))return true
    for(const [a,b,w,d] of m.returns)if(wall(a,b,w,d))return true
    if(m.lights)for(const [a,b,w,d] of m.lights)if(wall(a,b,w,d))return true
    if(m.bollards)for(const [a,b] of m.bollards)
      if(Math.hypot(u-a+s*b,v-b)<=r+.047)return true
    return false
  }
  if(m===artillery){
    const occupied=p=>inside((x-p.x)*p.c-(z-p.z)*p.s,(x-p.x)*p.s+(z-p.z)*p.c,p.w,p.d,r)
    return inside(u,v,m.foot,m.foot,r)||occupied(m.fountain)||m.carriages.some(occupied)
  }
  if(m.marker&&inside(u-m.marker[0],v-m.marker[1],m.marker[2],m.marker[3],r))return true
  if(m.kind==='northcote'){
    const {foot:w,depth:d,wall,door}=m,a=Math.abs(u),b=Math.abs(v)
    // Three open arches, a screened rear apse and two colonnades.
    if(inside(a-(w+door)/2,b-d+wall/2,(w-door)/2,wall/2,r)||
      inside(a-w+wall/2,b-(d+door)/2,wall/2,(d-door)/2,r)||
      inside(u,v+d-wall/2,w,wall/2,r)||
      v< -d&&Math.hypot(u,v+d)<=m.apse+r)return true
    for(const [x,z,w,d] of m.edges)if(inside(u-x,v-z,w,d,r))return true
    for(const x of m.posts)for(const z of m.rows)
      if(inside(a-x,v-z,m.post,m.post,r))return true
    return inside(u,v-m.rows[1],m.posts.at(-1),.033,r)
  }
  if(m.kind==='waikumete'){
    // Nearest point on either finite arc, including both exposed ends.
    const a=Math.abs(u),b=Math.abs(v),t=Math.min(m.arc,Math.atan2(a,b))
    const s=Math.sin(t),c=Math.cos(t),d=Math.min(m.outer,Math.max(m.inner,a*s+b*c))
    if(Math.hypot(a-d*s,b-d*c)<=r)return true
  }
  if(m.kind==='wellsford'){
    if(inside(Math.abs(u)-m.span,v,m.foot,m.foot,r))return true
    for(const path of m.walls){
      for(let i=1;i<path.length;i++){
        const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z
        const t=Math.max(0,Math.min(1,((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz)))
        if(Math.hypot(u-x-t*dx,v-z-t*dz)<=r+m.wing)return true
      }
      const [x,z]=path.at(-1)
      if(inside(u-x,v-z,.313,.313,r))return true
    }
    return false
  }
  if(m.tablet){
    const t=m.tablet
    return Math.hypot(u,v-Math.min(m.to,Math.max(m.from,v)))<=r+m.foot||
      inside(u-t.u,v-t.v,t.w,t.d,r)
  }
  return inside(u,v,m.foot,m.foot,r)
}
