// Point Resolution Estuary Bridge, Tāmaki Drive. The old shared
// footway is a two-way cycle track. The 2020 footbridge is a separate
// pair of beams on its seaward side. The four OSM centre lines overlap,
// so use the actual cross section for both drawing and walking.
//
// LINZ Auckland 2024 BA32_1000_3609, class 17. Rows are station, road
// crown, inland walk, cycleway and seaward walk heights in NZVD2016.
// The small skew is measured between the OSM axis and both outer rails.
const x0=3928.65,z0=-697.25
const d=Math.hypot(32.45,36.2),c=32.45/d,s=36.2/d
export const estuaryRows=[
  [-4.29,3.433,3.571,3.604,3.659],
  [-2,3.482,3.558,3.585,3.625],
  [0,3.537,3.551,3.577,3.602],
  [5,3.558,3.588,3.617,3.641],
  [9,3.589,3.634,3.63,3.658],
  [13,3.61,3.646,3.661,3.698],
  [17,3.633,3.656,3.675,3.724],
  [22,3.638,3.671,3.701,3.755],
  [25,3.625,3.688,3.707,3.754],
  [31,3.611,3.666,3.677,3.727],
  [35,3.587,3.643,3.664,3.718],
  [39,3.562,3.609,3.628,3.687],
  [43,3.546,3.585,3.619,3.673],
  [47,3.513,3.563,3.59,3.652],
  [48.65,3.505,3.553,3.583,3.649],
  [51,3.452,3.544,3.565,3.651],
  [53.69,3.381,3.522,3.545,3.586]
]
const roles=new Map([
  [15089904,1],[119880449,1],[15089903,1],
  [294439938,2],[294439939,2],[294268757,2],
  [1054981704,3],[884010772,3],[1059198197,3],
  [294269270,4],[294269271,4],[204999697,4]
])

// The footpath on land turns out towards the seawall and flares out
// before the two parallel barriers begin. Row = station, edges, level.
export const forelands=[
  [[-4.29,8.977,12.769,3.659],[-7.36,9.31,13.03,3.621],
   [-10.527,10.324,13.151,3.653],[-15.37,11.41,13.125,3.696]],
  [[53.69,8.977,12.769,3.586],[56.72,9.32,13.173,3.618],
   [59.93,10.523,13.312,3.627],[63.53,11.616,13.291,3.655]]
]
const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t)
function apron(u){
  const rows=forelands[u<0?0:1]
  const sign=u<0?-1:1
  for(let j=1;j<rows.length;j++){
    const a=rows[j-1],b=rows[j]
    if(sign*(u-b[0])>0)continue
    const f=(u-a[0])/(b[0]-a[0])
    return [a[1]+f*(b[1]-a[1]),a[2]+f*(b[2]-a[2]),a[3]+f*(b[3]-a[3])]
  }
}

// The adjacent path and road seats otherwise fight over the level on
// the banks. Use one plane beneath the cycle track and a second beneath
// the footpath. Leave the water cut between the abutments untouched.
export function estuaryBank(x,z,h){
  const [u,v]=estuaryAxes(x,z)
  const q=u<24?-4.29-u:u-53.69
  if(q< -2.13||q>12||v< -11.6||v>14.4)return h
  const weight=smooth((q+2.13)/1.49)*(1-smooth((q-2.84)/3.16))
  const edge=smooth((v+11.6)/1.46)*(1-smooth((v-12.975)/1.425))
  const road=u<24?3.423:3.371
  const walk=u<24?3.499:3.425
  const plane=road+(walk-road)*smooth((v-8.428)/1.626)
  const y=h+(plane-h)*weight*edge
  const a=q>0&&v>8.328&&apron(u)
  if(!a)return y
  const across=smooth((v-a[0]+.66)/.901)*(1-smooth((v-a[1])/.683))
  const end=u<24?u+15.37:63.53-u
  return y+(a[2]-.158-y)*across*smooth(q/1.8)*smooth(end/1.984)
}

export function nearEstuary(x,z){
  return x>3912&&x<3985&&z> -719&&z< -644
}
export function estuaryPlan(ways,r,points){
  const role=roles.get(r.id)
  // A long connector may have its other bridge approach at Ngāpipi.
  if(!role||!nearEstuary(points[0].x,points[0].z))return
  r.estuary=role
  if(!r.ramp)ways[role]=r
}
export function estuaryPoint(u,v){
  const p=v-.0116*(u-24)
  return [x0+c*u+s*p,z0+s*u-c*p]
}
export function estuaryAxes(x,z){
  const u=(x-x0)*c+(z-z0)*s
  return [u,(x-x0)*s-(z-z0)*c+.0116*(u-24)]
}
export function estuaryLevel(u,v,role){
  let j=1
  while(j<estuaryRows.length-1&&estuaryRows[j][0]<u)j++
  const a=estuaryRows[j-1],b=estuaryRows[j]
  const f=Math.min(1,Math.max(0,(u-a[0])/(b[0]-a[0])))
  const h=a[role]+(b[role]-a[role])*f
  const grade=role===1?-.0231*Math.abs(v+.556):role===2?-.016*(v+8.4):
    role===3?.021*(v-7.16):-.011*Math.abs(v-10.99)
  // Fade out the crossfall where the structure meets the ground mesh.
  return h+grade*Math.min(1,Math.max(0,(u+4.29)/4.29),Math.max(0,(53.69-u)/5.04))
}

export function estuaryDeck(ways,x,z,prior,margin,preferred,ground){
  if(!ways[1])return
  const [u,v]=estuaryAxes(x,z)
  const q=u<24?-4.29-u:u-53.69
  if(q>0){
    if(preferred||ground<2||ground>4.3)return
    const a=apron(u)
    if(a&&v>=a[0]&&v<=a[1]){
      if(prior!=null&&Math.abs(prior-a[2])>1.08)return
      return {height:a[2]-.052,route:ways[4],off:v-(a[1]+a[0])*.5,radius:(a[1]-a[0])*.5,dist:u}
    }
    // The protected cycle track is raised on the approach, even
    // where its OSM centreline lies inside the street's road width.
    // The causeway centrelines drift slightly relative to the fitted
    // deck axes. Beyond their road widths the ordinary raised pavement
    // already supplies a floor, so the transition ends at that line.
    const width=u<0?8.09:8.83
    const centre=.0116*(u-24)-(u<0?.01354*u:.0067*(u-d))
    const role=v>=5.447&&v<centre+width?3:v< -6.598&&v>centre-width?2:0
    if(!role||q>4.41)return
    const y=ground+(role===3?.17:.134)*(1-smooth(q/4.41))
    if(prior!=null&&Math.abs(prior-y)>1.08)return
    return {height:y-.052,route:ways[role],off:0,radius:1.3,dist:u}
  }
  const open=u>=0&&u<=48.65
  if(v< -10.037-margin||v>12.769+margin||open&&v>8.977+margin&&v<9.214-margin)return
  const role=v< -6.598?2:v<5.447?1:v<9.095?3:4
  const route=ways[role]
  if(!route||preferred&&roles.get(preferred.id)!==role&&preferred.name!==route.name)return
  const y=estuaryLevel(u,v,role)
  if(prior!=null&&Math.abs(prior-y)>1.08)return
  // The inside kerbs are traversable. Only the real outer parapets and
  // the narrow water opening between the two bridges block a crossing.
  const off=v-(role===4?10.987:-.517)
  return {height:y-.052,route,off,radius:role===4?1.557:9.278,walk:open,dist:u}
}
