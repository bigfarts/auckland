import {outerShelters,roofShadow} from './ferry-shelter-plan.js'

// The survey outline includes open boardwalks and glazed waiting
// rooms. Only the actual roof sections intercept ambient skylight.
function volume(x,z,a,b,bottom,top){
  return {x,z,east:a,south:b,bottom,top,path:[x,z,a,z,a,b,x,b]}
}
function bend(path,bottom,top){
  const x=path.filter((_,i)=>!(i%2)),z=path.filter((_,i)=>i%2)
  return {path,bottom,top,x:Math.min(...x),z:Math.min(...z),east:Math.max(...x),south:Math.max(...z)}
}
const masses=new Map([
  [3802844,[
    volume(4169.08,-2607,4182.08,-2560.62,6.47,8.556),
    volume(4181.13,-2606.13,4186.4,-2563.9,5.85,6.14),
    volume(4169.67,-2562.41,4186.64,-2554.35,6.32,6.701),
    volume(4169.14,-2555.98,4186.91,-2536.77,6.513,15.74),
    volume(4182.77,-2554.66,4197.89,-2544.88,6.73,7.015),
    bend([4162.01,-2518.72,4173.71,-2540.86,4188.51,-2533.53,4172.4,-2502.22],6.72,9.694),
    volume(4109.74,-2518.69,4167.75,-2502.28,6.67,9.694),
    volume(4117.15,-2519.44,4135.78,-2501.23,6.471,15.73),
    volume(4098.56,-2522.22,4123.42,-2518.1,6.702,6.93)
  ]],
  [-827785916,[volume(4169.68,-2610.18,4182.69,-2606.16,5.936,6.263)]],
  [-167250810367,[]],
  [4259716,[
    bend([21790.5,-8046.6,21793.6,-8033.3,21743.9,-8021.8,21740.8,-8035.1,
      21764.1,-8040.5,21761.1,-8053.6,21775.8,-8057,21778.8,-8043.9],6.416,10.644),
    bend([21744.2,-8022.1,21805,-8036,21806.3,-8030.8,21745.6,-8016.8],7.52,8.76),
    bend([21775.8,-8056.3,21782.6,-8057.6,21808.2,-8041.5,21805,-8036],6.672,7.557)
  ]],
  [-1210231728,[]],
  [-1210231729,[bend([21737,-8027.4,21742.2,-8028.8,21743.6,-8022.8,21738.4,-8021.6],5.792,6.453)]],
  [-1210231752,[bend([21712.6,-8018.2,21718,-8019.4,21718.6,-8017.1,21713.2,-8015.9],5.112,5.285)]]
])
for(const [id,list]of outerShelters)masses.set(id,list.map(m=>{
  const {path,bottom,top}=roofShadow(m)
  return bend(path,bottom,top)
}))
export function landingVolumes(id){return masses.get(id)}

// Limit polished-paving reflections to the immediate public halls.
export function nearWharfFloor(x,y,z,toRegion){
  if(!toRegion||y< -53||y> -44)return false
  if(x>23304&&x<23396&&z>990&&z<1073){
    const [u,v]=toRegion(x,z)
    return u>=21732&&u<21803&&v>=-8066&&v< -8013
  }
  if(x<4890||x>5054||z< -705||z> -558)return false
  const [u,v]=toRegion(x,z)
  return u>=4107&&u<4198&&v>=-2611&&v< -2497
}
