import {nearPuhiGate} from './maungawhau-court-plan.js'
import {bayPose,bayCar} from './parking-bay.js'

// Only stationary cars in the two surveyed rows. Use the shared fleet
// and approximate roof colours, without plates or vehicle identities.
// Coordinates, axis, body family and paint family.
const east=[
  [1249.79,1995.933,0.8741,2,2],
  [1249.095,1998.766,0.8418,4,1],
  [1248.676,2002.127,0.8108,2,3],
  [1248.09,2006.949,0.7844,2,3],
  [1247.771,2011.332,0.665,1,1],
  [1246.839,2017.099,0.7084,2,1],
  [1246.081,2020.716,0.6617,3,3],
  [1245.713,2024.533,0.5769,2,3],
  [1245.006,2028.266,0.5817,4,3],
  [1244.25,2031.988,0.5731,2,2],
  [1241.254,2040.74,0.6054,0,5]
]
const west=[
  [1192.115,2057.281,-2.652,2,4],
  [1194.986,2056.844,-2.656,0,1],
  [1197.856,2056.269,0.512,4,3],
  [1204.632,2057.786,-1.463,2,4],
  [1195.05,2068.33,-0.207,0,1],
  [1197.979,2068.848,-0.241,4,4],
  [1200.89,2068.046,-0.277,0,1],
  [1203.68,2067.439,-0.328,2,5],
  [1206.38,2067.34,-0.34,3,1]
]

function position([x,z,yaw,kind,colour]){
  const tx=Math.sin(yaw),tz=Math.cos(yaw)
  const rect=[[-26,-13],[26,-13],[26,13],[-26,13]]
    .flatMap(([u,v])=>[tx*u+tz*v,tz*u-tx*v])
  const {id,scale}=bayPose({x,z},rect,(kind+1)|(colour<<4))
  return {x,z,yaw,tx,tz,kind,id,scale}
}
const rows=[east.map(position),west.map(position)]
export function puhiParking(b){
  if(!nearPuhiGate(b.cx,b.cz,b.size*.5))return
  for(const row of rows)for(const p of row){
    if(!b.covers(p.x,p.z))continue
    const model=bayCar(b,p)
    if(!model)continue
    // The eastern row is at road level. The western car park sits
    // on the same raised, sealed surface as the rest of the city.
    if(row===rows[0])model[3]-=.132
    b.cars.push(model)
  }
}
