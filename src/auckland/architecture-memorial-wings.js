// BA32 3806, 2024. Project each north wing from its own registered
// wall. u increases to the viewer's right, v out towards the drive.
// The fountain axis is slightly off the centre of the archive edge.
function wing(cx,cz,yaw,w,shift,title){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return {cx,cz,c,s,w,yaw,title,x:cx+c*shift,z:cz-s*shift,l:-w*.5-shift,r:w*.5-shift}
}
export const wings=[
  wing(2435.85,447.8,-1.599198,17.6071,.432,'PALESTINE'),
  wing(2521.4,449.8,1.547545,17.20465,-.127,'GALLIPOLI')
]
export const wingPoint=(p,u,v)=>[p.x+p.c*u+p.s*v,p.z-p.s*u+p.c*v]
export const landings=[[5.34,77.466],[5.692,77.331],[6.044,77.187]]
export const bowlFoot=2.342

function local(x,z){
  const p=wings[x<2479?0:1],a=x-p.x,b=z-p.z
  const u=a*p.c-b*p.s,v=a*p.s+b*p.c,w=Math.abs(u)
  return [u,v,Math.max(w,v,(w+v)*Math.SQRT1_2),p]
}
export function wingFloor(x,z){
  const [,v,d]=local(x,z)
  if(v>=0)for(const [r,h] of landings)if(d<=r)return h
  return null
}
export function wingBarrier(x,z,margin){
  const [u,v,,p]=local(x,z)
  if(v<-.36)return false
  return u>=p.l-margin&&u<=p.r+margin&&v<.287+margin||Math.hypot(u,v)<bowlFoot+margin
}
export function wingGrade(x,z,h){
  const [,v,d]=local(x,z)
  const [radius,low]=landings[2]
  // Keep the stiffer terrain grid under the lowest riser, then
  // feather it into the approach paving beyond the clipped corners.
  const gap=Math.max(-v,d-radius)
  if(gap>=1.6||h<=low-.254)return h
  const target=low-.254
  return target+(h-target)*Math.max(0,(gap-.45)/1.15)
}
