// The two OSM bridge buildings over Federal Street both carry
// building:min_level=4. Preserve their independent measured roof levels
// and keep the shared street unobstructed below the hanging decks.
export const federalFrame=[1106,-801,Math.atan2(.34156,.93985)]
export const hotelBridges=[
  {id:-867897493,left:-5.637,right:6.911,v:-.161,depth:4.137,soffit:38.203,top:42.233},
  {id:-321549478,left:-5.382,right:7.613,v:-22.575,depth:5.89,soffit:42.878,top:47.112}
]
export const federalVolumes=hotelBridges.map(({id,left,right,v,depth,soffit,top})=>
  [id,federalFrame,[[left,v-depth*.5,right,v+depth*.5,soffit,top]]])
export function hotelAirbridge(id){
  if(id===-867897493)return hotelBridges[0]
  if(id===-321549478)return hotelBridges[1]
}

// The Grand shares a parcel with the conference podium. Its street edge
// runs south from the north-west corner, at a slight angle to the bridges.
// Recess only the lobby portion of that edge beneath the copper panels.
export const grand={
  id:3972652,x:1112.25,z:-799.05,c:-.37171931738,s:.928345167,
  left:-13.943,right:12.211,back:-3.199,head:36.165,lip:.347,
  door:-5.124,radius:3.042,half:2.017,posts:[-10.622,.607,9.734]
}
export const grandGrade=(u,v)=>31.207+.0104*u-.0351*v
export function grandLocal(x,z){
  const dx=x-grand.x,dz=z-grand.z
  return [dx*grand.c+dz*grand.s,dz*grand.c-dx*grand.s]
}
export function doorFront(u){
  const {back,door,radius,half}=grand
  const x=Math.min(half,Math.abs(u-door))
  return back+Math.sqrt(radius*radius-x*x)-Math.sqrt(radius*radius-half*half)
}
export function grandAccess(x,z,r){
  const [u,v]=grandLocal(x,z)
  return u>grand.left+r&&u<grand.right-r&&v>doorFront(u)+r+.09
}
export function grandFloor(x,z){
  const [u,v]=grandLocal(x,z)
  if(u>grand.left&&u<grand.right&&v>grand.back&&v<grand.lip)return grandGrade(u,v)
  return null
}
export function grandBlocked(x,z,r){
  const [u,v]=grandLocal(x,z)
  if(Math.abs(v+.341)>.207+r)return false
  return grand.posts.some(x=>Math.hypot(x-u,v+.341)<r+.207)
}
