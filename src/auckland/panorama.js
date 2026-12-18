// Keeping the loading still and the live flight in a single camera frame
// makes the whole panorama explorable. X,Z in survey metres, yaw and
// pitch in radians, eye in NZVD2016 metres, vertical field in degrees.
export const openingFrame=[-458,-3346,-2.518,-.154,97.7,39.8]
export const outlook={
  name:'Harbour Bridge outlook',sub:'Opening view · Waitematā Harbour',
  x:openingFrame[0],z:openingFrame[1],pose:openingFrame.slice(2)
}
// A second calibrated frame covers the Northcote moorings, Alma
// Street and the bridge. This camera works at any time of day.
export const northcotePanorama={
  name:'Northcote Point panorama',sub:'Stokes Point · Waitematā Harbour',
  x:-357.65,z:-4011.91,pose:[-2.85141,-.01641,128.86,40.918]
}
export const onewa={
  name:'Te Onewa Northcote Point Wharf',sub:'Northcote Point',
  x:-220.63,z:-3346.712,pose:[2.374,-.067]
}
