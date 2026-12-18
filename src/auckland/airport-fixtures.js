import {airportPoint,origin} from './airport-plan.js'

// One source for the visible LED hardware, the night projectors and
// the directional daylight probes. Coordinates are in metres NZVD.
export const hubStart=3.78,hubPitch=15.415
const C=Math.cos(origin[2]),S=Math.sin(origin[2])
const bounds={x:Infinity,z:Infinity,right:-Infinity,end:-Infinity}
function strip(u,v,y,width,depth,tint){
  const [x,z]=airportPoint(u,v)
  bounds.x=Math.min(bounds.x,x);bounds.z=Math.min(bounds.z,z)
  bounds.right=Math.max(bounds.right,x);bounds.end=Math.max(bounds.end,z)
  const vertical=depth>width
  return {u,v,y,width,depth,tint,x,z,
    height:y-.069,length:Math.max(width,depth),
    ax:vertical?-S:C,az:vertical?C:S}
}

export const hubStrips=Array.from({length:14},(_,i)=>{
  const u=hubStart+(i+.5)*hubPitch
  const list=[]
  for(const v of [32.454,65.113])for(const side of [-1,1]){
    list.push(strip(u+side*hubPitch*.25,v,10.571,.111,v<50?3.659:6.477,0xffedd5))
  }
  for(const v of [10.343,25.721,43.183,56.495]){
    list.push(strip(u,v,10.862,5.118,.152,0xfff2de))
  }
  return list
})
export const hubLighting={...bounds,bottom:3.9,top:11.128,fixtures:hubStrips.flat()}
