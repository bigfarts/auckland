// The Capitol Cinema spans both survey polygons. Station u increases
// south along Dominion Road, v towards the kerb. The wall, marquee,
// interrupted pitched roof and upper cornice are from BA31_1000_4250.
export const capitol={
  id:3967240,north:3967589,x:-299.35,z:3460.75,
  c:-.26865758868318446,s:.9632357447909297,
  left:-17.46,right:5.512,centre:-6.114,front:-1.118,
  canopy:3.698,door:-3.037,lip:-.947,opening:2.387
}
export const festoonSpan={start:-34.427,step:1.558,v:-2.174,span:21.39,count:11}
export const capitolRow={
  3967231:[-36.311,-31.531,-1.312,-19.111,0],
  3967234:[-31.531,-25.734,-1.345,-24.81,1],
  3967237:[-25.734,-17.507,-1.389,-23.328,2]
}

const {id,north,x,z,c,s,left,right,centre,front,opening,door,lip,canopy}=capitol
const frame=[x,z,Math.atan2(s,c)]
const lower=centre-opening,upper=centre+opening
// Leave the public lane on the south open. At the rear, the roof and
// the north wing extend past the single cadastral rectangle.
const solids=[
  [left,-10.251,lower,front,46.89,61.761],
  [upper,-10.251,right,front,46.89,62.146],
  [lower,-10.251,upper,door,46.89,63.391],
  [-9.563,-16.444,right,-10.251,46.032,63.167],
  [-9.563,-37.55,right,-16.444,45.726,61.855],
  [left,-19.526,-12.119,-10.251,46.017,58.818],
  [-12.119,-11.244,-9.563,-10.251,46.017,58.47]
]
export const capitolVolumes=[
  [id,frame,[
    ...solids.slice(0,5),
    [lower,door,upper,front,53.234,63.297],
    [left,-2.472,right,-.922,53.177,63.982],
    [left,front,centre-canopy,1.892,53.168,53.362],
    [centre+canopy,front,right,1.999,53.168,53.362],
    [centre-canopy,front,centre+canopy,2.39,53.827,54.287]
  ]],
  [north,frame,solids.slice(5)],
  ...Object.entries(capitolRow).map(([id,[l,r,f,d]])=>[+id,frame,[
    [l,d,r,f-12.867,46.1,53.623],
    [l,f-12.867,r,f,46.1,57.906],
    [l,f,r,1.887,53.779,54.298]
  ]])
]
export const capitolPoint=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
export const capitolGrade=(u,v)=>50.083+(u-centre)*.00391-(v-lip)*.0371
export function capitolBlocked(X,Z,r){
  const dx=X-x,dz=Z-z,u=dx*c+dz*s,v=dz*c-dx*s
  for(const [a,b,d,e] of solids)if(u>a-r-.036&&u<d+r+.036&&v>b-r-.04&&v<e+r+.049)return true
  return Math.abs(u-centre)<opening+r&&Math.abs(u-centre)>opening-r-.164&&v>door&&v<front+r+.177
}
export function capitolFloor(X,Z){
  const dx=X-x,dz=Z-z,u=dx*c+dz*s,v=dz*c-dx*s
  if(v>=door&&v<lip&&Math.abs(u-centre)<opening)return capitolGrade(u,v)
}
