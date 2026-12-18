// Kiwi International, Queen Street. +u runs towards Queen Street along
// the north elevation. LINZ 2024 orthophoto, 1 m surface returns and
// pickup photographs fix the porte-cochère, planter, lane and stairs.
// The short vestibule and individual risers are approximations.
export const kiwi={
  id:3919933,x:982,z:37,yaw:-.37045,
  door:21.156,half:1.277,canopy:1.377,post:-16.824,
  toe:-13.217,back:-9.46,run:.327,rise:.183,steps:4,drive:58.546,
  west:.344,east:65.66,north:-17.089,south:-12.819,bed:-18.193,
}
const k=kiwi,c=Math.cos(k.yaw),s=Math.sin(k.yaw)
export const kiwiPoint=(u,v)=>[k.x+c*u+s*v,k.z-s*u+c*v]
export const kiwiLocal=(x,z)=>[c*(x-k.x)-s*(z-k.z),s*(x-k.x)+c*(z-k.z)]
export const nearKiwi=(x,z)=>x>985&&x<1052&&z>18&&z<51
export const kiwiSill=i=>k.drive+i*k.rise
export const kiwiNose=i=>k.toe+(i-1)*k.run
export const kiwiFront=u=>-13.019+.00491*(u-7.281)

export const kiwiLevels=[
  [k.west,k.drive],[22.62,k.drive],[24.25,58.386],[28.32,57.988],[32,57.543],
  [36.24,56.969],[39.9,56.802],[45.86,56.727],[51.6,56.609],[57.1,56.572],
  [61.62,56.603],[64.016,56.636],[k.east,56.636]
]
export function kiwiGrade(u,v,world){
  let y=k.drive
  for(let i=1;i<kiwiLevels.length;i++){
    const [l,lo]=kiwiLevels[i-1],[r,hi]=kiwiLevels[i]
    if(u>r)continue
    y=lo+(hi-lo)*(u-l)/(r-l)
    break
  }
  // Blend into the actual walking surface inside the kerb. The final
  // 3.2 m to the footpath belong to the public Queen Street crossing.
  if(u>36.24&&world){
    const natural=world.terrain(...kiwiPoint(u,v))+.139
    return natural+Math.max(0,y-natural)*Math.min(1,(k.east-u)/2.22)
  }
  return y
}

export function kiwiAccess(x,z,r){
  const [u,v]=kiwiLocal(x,z)
  return v>k.toe-.033-r&&v<k.back-r&&Math.abs(u-k.door)<k.half-.124-r
}
export function kiwiFloor(x,z,world){
  const [u,v]=kiwiLocal(x,z)
  if(u<k.west||u>k.east||v<k.north)return null
  if(v>=k.toe&&v<=k.back&&Math.abs(u-k.door)<=k.half)
    return kiwiSill(Math.min(k.steps,1+Math.floor((v-k.toe)/k.run)))
  if(v>(u<7.328?-9.046:k.south))return null
  return kiwiGrade(u,v,world)
}
export function kiwiBlocked(x,z,r){
  const [u,v]=kiwiLocal(x,z),d=Math.abs(u-k.door)
  if(u>k.west-r&&u<36.71+r&&v<k.north+.017+r&&v>k.bed-.104-r)return true
  if(d<k.canopy+.084+r&&d>k.canopy-.084-r&&Math.abs(v-k.post)<r+.084)return true
  if(d<k.half+.085+r&&d>k.half-.123-r&&v>k.toe-.054-r&&v<k.back+r)return true
  return false
}
