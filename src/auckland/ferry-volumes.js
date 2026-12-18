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
  [-167250810367,[]]
])
export function landingVolumes(id){return masses.get(id)}

// Limit polished-paving reflections to the immediate public halls.
export function nearWharfFloor(x,y,z,toRegion){
  if(!toRegion||y< -53||y> -44||x<4890||x>5054||z< -705||z> -558)return false
  const [u,v]=toRegion(x,z)
  return u>=4107&&u<4198&&v>=-2611&&v< -2497
}
