// Visitor facilities at Puhi Huia Road, Maungawhau. The old mapped
// rectangle falls under the larger trees west of the present pavilion.
// 2024 returns give a nearly level deck at 141.09, a shallow ridge at
// 143.60 and a separate screen frame at 143.76. NZVD metres throughout.
// https://www.ltdarch.co.nz/commercial/maungawhau
export const visitorWC={
  id:-906971178,x:1244.9349683995872,z:2047.4423659624508,
  c:.8790668996740085,s:-.4766984223778454,yaw:.4968950959253445,
  level:141.095,west:-1.734,east:11.392,north:-3.612,south:-1.398,
  posts:[-5.43,-4.17,-2.91,-1.65,-.39],kerb:-4.592
}
const {x:cx,z:cz,c,s,level,west,east,north,south}=visitorWC
export function visitorWorld(u,v){return [cx+c*u-s*v,cz+s*u+c*v]}
export function visitorLocal(x,z){return [(x-cx)*c+(z-cz)*s,(z-cz)*c-(x-cx)*s]}
export const nearVisitorWC=(x,z)=>x>1237&&x<1256&&z>2037&&z<2052

// First row shares the pavement boundary and falls at the raised zebra.
// Each approach quadrilateral uses the same diagonal for rendering and feet.
const planes=[
  [[-5.38741178,140.710391,-1.99932071],[-6.32414773,140.854812,-.99773659],[-7.26088369,141.032141,.00384753]],
  [[-4.122,140.816,-2.869],[-4.881,140.936,-.925],[-5.712,141.095,.897]],
  [[-3.507,140.923,north],[-3.393,141.005,-1.731],[-3.351,141.072,.035]],
  [[west,level,north],[west,level,-2.486],[west,level,south]],
  [[east,level,north],[east,level,-2.486],[east,level,south]]
]
export const visitorPanels=[],visitorRails=[]
for(let i=1;i<planes.length;i++){
  const l=planes[i-1],r=planes[i],wood=i===planes.length-1
  for(let j=0;j<2;j++){
    visitorPanels.push([l[j],l[j+1],r[j+1],wood],[l[j],r[j+1],r[j],wood])
  }
  visitorRails.push([l[0],r[0],wood,true])
  if(!wood)visitorRails.push([l[2],r[2],false])
}
visitorRails.push([planes.at(-2)[2],[.716,level,south],true],[planes.at(-1)[0],planes.at(-1)[2],true,true])

export function visitorFloor(x,z){
  const [u,v]=visitorLocal(x,z)
  for(const [a,b,d] of visitorPanels){
    const i=b[0]-a[0],j=b[2]-a[2],k=d[0]-a[0],l=d[2]-a[2]
    const q=i*l-j*k
    const t=((u-a[0])*l-(v-a[2])*k)/q,r=((v-a[2])*i-(u-a[0])*j)/q
    if(t>=-.00001&&r>=-.00001&&t+r<=1.00001)
      return a[1]+(b[1]-a[1])*t+(d[1]-a[1])*r
  }
  return null
}
export function visitorBlocked(x,z,r){
  const [u,v]=visitorLocal(x,z)
  if(u>.668-r&&u<11.201+r&&Math.abs(v)<1.507+r)return true
  for(const [a,b] of visitorRails){
    const dx=b[0]-a[0],dz=b[2]-a[2]
    const t=Math.max(0,Math.min(1,((u-a[0])*dx+(v-a[2])*dz)/(dx*dx+dz*dz)))
    if((u-a[0]-t*dx)**2+(v-a[2]-t*dz)**2<(r+.068)**2)return true
  }
  if(Math.abs(v-visitorWC.kerb)<.099+r)
    for(const p of visitorWC.posts)if(Math.abs(u-p)<.099+r)return true
  return false
}
