// Northern and southern wall lines, dogleg and pedestrian doorway at
// the foot of the Library court. NZTM plan from OSM, corrected to the
// BA32 3604 coping returns. Last bays under scaffold in 2024: interpolate
// between the surviving visible ends, not the temporary construction roof.
const x=1714.9,z=-574,c=Math.cos(.6934193),s=Math.sin(.6934193)
const corners=[
  // u, v in the library survey frame, top, low and high grade NZVD
  [21.62,-63.242,44.377,41.068,41.91],
  [51.276,-45.035,44.124,40.944,41.883],
  [49.48,-40.573,44.167,40.83,41.573],
  [70.65,-30.859,43.921,40.577,40.703],
  [89.064,-22.187,43.019,40.535,40.941]
]
const vertices=corners.map(([u,v,top,lo,hi])=>({x:x+c*u-s*v,z:z+s*u+c*v,top,lo,hi}))
export const barracks=vertices.slice(1).map((b,j)=>{
  const a=vertices[j],dx=b.x-a.x,dz=b.z-a.z
  const len=Math.hypot(dx,dz),tx=dx/len,tz=dz/len
  const interpolate=(k,u)=>a[k]+(b[k]-a[k])*u/len
  const point=(u,d=0)=>[a.x+tx*u-tz*d,a.z+tz*u+tx*d]
  const top=u=>j<3?interpolate('top',u):a.top-.009*u-.72*Math.max(0,(u-13)/(len-13))
  return {j,len,tx,tz,top,point,interpolate,yaw:Math.atan2(-dz,dx)}
})
export const doorwayHalf=.918
export function barrackBanks(put){
  let prev=null
  for(const e of barracks.slice(0,3)){
    const {point,len,interpolate,j}=e
    function sample(u,strength=1){
      // At the inside return, put the buried part of the footing
      // toward the lower face. This keeps the higher ground in the
      // 646 mm wall instead of a little wedge on the bench terrace.
      const [x,z]=j===1&&u===len?barracks[2].point(0,-.18):point(u)
      const b={x,z,u,lo:interpolate('lo',u),hi:interpolate('hi',u),strength}
      if(prev){
        const dx=x-prev.x,dz=z-prev.z,l=Math.hypot(dx,dz)
        put({a:prev,b,len:l,dx,dz,nx:-dz/l,nz:dx/l,spec:'basalt'})
      }
      prev=b
    }
    if(j===0){sample(0,0);sample(.91)}
    if(j<2)sample(len)
    else{sample(len-8);sample(len-4,0)}
  }
}
