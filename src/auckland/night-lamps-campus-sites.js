import {clockPoint,clockFrame} from './streetscape-princes.js'

// Princes Street in the Old Arts survey frame. The paired road/path
// brackets, single road arms and zebra poles are visible in KartaView
// 3315317. Their stations are estimates from the marked bays and kerb
// ramps. Elevations follow the interpolated footway, including the kerb.
const posts=[
  [-35.122,-73.32,46.382,1],
  [-35.023,-53.87,46.312,1],
  [-35.490,19.184,46.012,2],
  [-35.670,81.743,45.872,2],
  [-35.979,105.97,45.722,2],
  [-18.011,9.168,46.202,0],
  [-30.743,14.811,46.162,0]
]
export const princesPosts=posts.map(([u,v,y,arms])=>{
  const [x,z]=clockPoint(u,v)
  const yaw=(u< -24?1:-1)*Math.PI*.5-clockFrame[2]-.0072
  const heads=[]
  function arm(angle,reach,h,type){
    heads.push({angle,reach,h,type,
      x:x+reach*Math.sin(angle),z:z+reach*Math.cos(angle),y:y+h})
  }
  if(!arms){
    // The crossings have their own short, staggered arms reaching
    // diagonally over the first lane, aimed into the white bars.
    arm(yaw+.271,2.061,5.876,'arterial')
  }else{
    arm(yaw,2.948,8.813,'local')
    if(arms===2)arm(yaw+Math.PI,2.524,8.229,'park')
  }
  return {x,y,z,yaw,heads,crossing:!arms}
})
