// Approximate the surveyed concave roof profile with four octagonal
// volumes for the irradiance field. Leave the broad opening clear.
const ring=r=>Array.from({length:8},(_,i)=>{
  const a=(i+.5)*Math.PI/4,d=r/Math.cos(Math.PI/8)
  return [d*Math.cos(a),d*Math.sin(a)]
})
export const rotundaVolumes=[[3973018,[1571.339,-526.504,.37926],[
  [ring(3.639),41.13,42.714],
  [ring(4.592),46.314,46.699],
  [ring(3.125),46.564,47.098],
  [ring(1.925),46.961,47.784],
  [ring(1.117),47.686,49.632]
]]]
