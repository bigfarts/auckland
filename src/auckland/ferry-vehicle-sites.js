// The simulated vehicle ferries lower their bow ramps to the existing
// public slips. The pedestrian lane is on the starboard edge, 4.18 m
// from the centreline. Bearings are clockwise from regional north.
function slip(x,z,y,bearing){
  const r=bearing+Math.PI
  const gate={
    x:x+4.18*Math.cos(r),z:z+4.18*Math.sin(r),y,r,
    side:1,gap:9,reverse:true,vehicle:true,
    exitYaw:Math.PI-bearing
  }
  return gate
}
export const vehicleSites={
  9793:slip(24797.4,-4806.07,1.19,1.503),
  9699:slip(13041.83,2817.5,1.5,.012),
  9719:{...slip(523.25,-2045.7,.9,.012737),exitYaw:-2.121}
}
