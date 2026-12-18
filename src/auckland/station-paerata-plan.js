// Paerātā platform 1 opens into the western pad before the closed
// Paerātā Rise gates. OSM platform 1049457861 and entrance 1546505082
// are wider here than the interpolated strip used for the running line.
// Keep the measured track edge unchanged. Bring only the extra wedge up
// to the finished gate sill, using the same surface for mesh and feet.
export const paerataGate=[-22.947,7.121,44.655,1,-.021,3,true]
const [cx,cz,y,,yaw]=paerataGate
const co=Math.cos(yaw),si=Math.sin(yaw)
export const wingEdge=[
  [-35.28,-5.77],[-34.74,11.52],[-28.99,11.65],[-23.56,11.81],
  [-18.60,11.82],[-14.53,12.05],[-14.36,7.55]
]
export function outerCourt(u){
  if(u<wingEdge[0][0]||u>wingEdge.at(-1)[0])return -Infinity
  for(let i=1;i<wingEdge.length;i++){
    const [r,b]=wingEdge[i]
    if(u>r)continue
    const [l,a]=wingEdge[i-1]
    return a+(b-a)*(u-l)/(r-l)
  }
}
export const courtLevel=(p,v)=>v>=0?y:y+(p.by-y)*v/p.b

// Local fence axis in gate coordinates. The rear pad is on the outside
// of the closed station. It does not create an exit to the road reserve.
export const gateBoundary=[
  [-12.017,-.68],[-4.235,-.68],[-3.768,-.953],[-3.228,-.953],
  [.047,-.953],[.047,-1.875],[1.451,-1.875],[3.699,-1.875],
  [3.699,-.681],[8.575,-.681]
]
export function westBarrier(u,v,h){
  if(u< -35.8||u> -13.83||v< -5.22||v>12.6||h!=null&&Math.abs(h-y)>2.8)return false
  const x=(u-cx)*co-(v-cz)*si,z=(u-cx)*si+(v-cz)*co
  // The manual gate and the fare barriers are shut. The left-hand
  // kiosk projects farther into the platform than the readers.
  if(x>1.247&&x<3.911&&z> -2.514&&z<.331)return true
  if(x> -4.317&&x< -3.948&&z> -2.337&&z< -.372)return true
  if(Math.abs(Math.abs(x)-3.587)<.294&&Math.abs(Math.abs(z)-1.787)<.287)return true
  if(Math.abs(u+35.28-.03123*(v+5.77))<.227&&v> -4.79&&z< -.328||
     Math.abs(u+14.36)<.227&&v> -5.033&&z< -.332)return true
  for(let i=1;i<gateBoundary.length;i++){
    const [a,c]=gateBoundary[i-1],[r,t]=gateBoundary[i]
    if(x<a-.231||x>r+.231||z<Math.min(c,t)-.231||z>Math.max(c,t)+.231)continue
    const dx=r-a,dz=t-c
    const q=Math.min(1,Math.max(0,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz)))
    if((x-a-dx*q)**2+(z-c-dz*q)**2<.0534)return true
  }
  // The compact marker and ends of the ticket equipment are solid
  // even where the narrow visible line of the shutter steps back.
  return x> -3.454&&x<1.667&&z> -2.035&&z<1.133
}

// Park and ride side. Positive x is left when walking from the bridge.
// The wide passage is at this end of the row in the opening survey.
export const paerataMain=[-59.084,-71.147,50.583,-1,-.112,5]
export const fareUnits=[-2.544,-1.527,-.509,.509,1.435,2.728]
export const mainFittings=[
  // Kiosk, payment machines and the help column.
  [4.934,7.116,-1.642,.321],
  [-4.895,-2.981,-.178,.771],
  [-5.462,-4.855,-.339,1.652],
  [-5.221,-4.928,1.725,1.994],
  // Returns beside the entry and support uprights.
  [-4.802,-2.653,-1.169,-1.054],
  [2.841,4.683,-.272,-.187],
  [3.947,4.024,-4.10,-.149],
  [-3.349,-3.243,-4.10,-1.074]
]
const [px,pz,py,,angle]=paerataMain
const c=Math.cos(Math.PI+angle),r=Math.sin(Math.PI+angle)
export function mainBarrier(u,v,h){
  if(u< -68||u> -50.2||v< -78||v> -64||h!=null&&Math.abs(h-py)>2.7)return false
  const x=(u-px)*c-(v-pz)*r,z=(u-px)*r+(v-pz)*c
  if(Math.abs(z)<1.088)for(const at of fareUnits)if(Math.abs(x-at)<.296)return true
  for(const [a,b,l,d] of mainFittings)if(x>a-.187&&x<b+.187&&z>l-.187&&z<d+.187)return true
  const post=x<0&&z>0?2.892:4.622
  if(Math.abs(Math.abs(x)-post)<.298&&Math.abs(Math.abs(z)-1.787)<.295)return true
  if(Math.abs(z-4.581)<.267)for(let i=-3;i<=3;i++)if(Math.abs(x-.509-i*1.598)<.261)return true
  return false
}
