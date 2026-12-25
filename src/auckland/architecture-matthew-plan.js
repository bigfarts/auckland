// Survey frame in metres. +U goes up to Hobson, +V faces Wellesley.
// The origin is the centreline of the Federal Street chancel.
export const matthewAxes=[1039.1,-681.57,.362-Math.PI]
const [x0,z0,angle]=matthewAxes,c=Math.cos(angle),s=Math.sin(angle)
export function matthewPoint(u,v){return [x0+c*u-s*v,z0+s*u+c*v]}
function local(x,z){return [c*(x-x0)+s*(z-z0),c*(z-z0)-s*(x-x0)]}

// Horizontal treads, in the same frame as the threshold masonry. On the
// hillside a straight flight out of the tower would run into the aisle.
export const matthewSteps=[
  [17.08,18.36,12.66,14.22,38.145],
  [20.04,21.45,12.66,14.22,37.025]
]
for(let k=1;k<=6;k++){
  matthewSteps.push([18.08+.28*k,18.36+.28*k,12.66,14.22,38.145-.16*k])
  matthewSteps.push([20.04,21.45,13.94+.28*k,14.22+.28*k,37.025-.137*k])
}
for(const v of [-3.45,3.45]){
  matthewSteps.push([46.83,47.46,v-1.08,v+1.08,38.16])
  if(v>0)matthewSteps.push([47.46,47.78,v-1.13,v+1.13,38.003])
}
// The measured porch and projecting piers extend past the 10 cm LINZ ring.
export const matthewCheeks=[
  [17.52,18.36,14.22,14.454,39.067,39.067],
  [18.36,20.04,14.22,14.454,39.067,37.947],
  [19.805,20.04,14.454,15.9,37.947,36.927],
  [21.45,21.684,12.53,14.22,37.947,37.947],
  [21.45,21.684,14.22,15.9,37.947,36.927]
]
export function nearMatthew(x,z){
  return x>990&&x<1036&&z> -710&&z< -685
}
export function matthewFloor(x,z){
  const [u,v]=local(x,z)
  for(const [a,h,l,r,y] of matthewSteps)if(u>=a&&u<=h&&v>=l&&v<=r)return y
  return null
}
export function matthewBlocked(x,z,r){
  const [u,v]=local(x,z)
  if(u>45&&u<46.88+r&&Math.abs(v)<5.19+r)return true
  if(u>46.4&&u<47.36+r&&(Math.abs(v)<1.77+r||Math.abs(Math.abs(v)-5)<.284+r))return true
  for(const [l,h,a,d] of matthewCheeks)if(u>l-r&&u<h+r&&v>a-r&&v<d+r)return true
  return false
}
