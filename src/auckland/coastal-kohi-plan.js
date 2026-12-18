// 2024-25 LINZ orthophotography and 2024 laser returns, BA32 1:1,000
// 3619. Work in the yacht club's axes. u runs along the seaward balcony,
// v is landward. Heights include the surface course above the lidar fit.
export const clubYaw=Math.atan2(8.5,11.8)
const c=Math.cos(clubYaw),s=Math.sin(clubYaw)

export const clubSpot=(u,v)=>[8765+c*u+s*v,-525.1-s*u+c*v]
export const clubLevel=3.394
export const slipEdge=-3.189

// u, seaward edge of concrete, back of concrete, absolute walking height.
// The trolley ramp narrows towards the rigging deck. Its inshore edge
// runs against the stone wall, which bends twice along this short run.
export const clubSlip=[
  [-29.924,7.622,11.872,2.297],[-26.413,8.272,12.652,2.364],
  [-24.174,8.748,13.155,2.469],[-21.883,9.359,13.679,2.632],
  [-20.092,9.841,14.087,2.761],[-17.327,10.566,14.481,2.951],
  [-14.329,11.382,14.912,3.198],[-12.017,12.006,15.246,3.373],
  [-10.529,12.487,15.459,3.391],[-6.786,12.933,15.991,clubLevel],
  [slipEdge,13.297,16.273,clubLevel]
]
export const apronEnd=16.369
export const apronBend=15.123
const mix=(a,b,t)=>a+t*(b-a)

function clubCoords(x,z){
  if(x<8742||x>8789||z< -540||z> -492)return
  x-=8765
  z+=525.1
  return [c*x-s*z,s*x+c*z]
}
function deckAt(u,v,margin=0){
  if(u>=slipEdge&&u<=4.869&&v>=2.106&&v<=apronEnd){
    if(v>=apronBend)return mix(clubLevel,3.293,(v-apronBend)/(apronEnd-apronBend))
    if(u<=2.314)return clubLevel
  }
  if(u>slipEdge||u<clubSlip[0][0]-margin)return
  for(let i=1;i<clubSlip.length;i++){
    const [x,a,b,h]=clubSlip[i-1],[p,r,t,q]=clubSlip[i]
    if(u>p)continue
    const f=Math.max(0,(u-x)/(p-x))
    if(v>=mix(a,r,f)-margin&&v<=mix(b,t,f)+margin)return mix(h,q,f)
    return
  }
}
export function clubFloor(x,z){
  const uv=clubCoords(x,z)
  if(uv)return deckAt(...uv)
}
export function clubGrade(x,z,raw){
  const uv=clubCoords(x,z)
  if(!uv)return
  const [u,v]=uv
  const h=deckAt(u,v,1.24)
  if(h==null){
    if(u>slipEdge-1&&u<15.042&&v>=-2.177&&v<15.584)return Math.min(raw,2.648)
    return
  }
  // The last two metres disappear into the sand. A smooth lead-in
  // keeps terrain triangles below the lip and footsteps on the slope.
  if(u<=clubSlip[0][0]+1.31)return mix(raw,h-.116,Math.min(1,(u-clubSlip[0][0]+1.24)*.91))
  return Math.min(raw,h-.214)
}
