// New Lynn rail trench. Five daylight openings separated by short
// cut-and-cover bridges. Coordinates in metres eastwards along the
// platform, then northwards transverse to it. Plan follows OSM trench
// 857957039/40/43/49/52 and platform 931360679 checked against LINZ.
// The bare-earth surface interpolates across both levels at crossings.
// Keep the lip and the track formation as separate NZVD profiles.
export const originX=-5794.35,originZ=5666.75,azimuth=.36098
const c=Math.cos(azimuth),s=Math.sin(azimuth)
const mix=(a,b,w)=>a+(b-a)*w
const unit=t=>t<0?0:t>1?1:t
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export const lynnPoint=(u,v)=>[originX+c*u-s*v,originZ-s*u-c*v]
export const lynnLocal=(x,z)=>[c*(x-originX)-s*(z-originZ),-s*(x-originX)-c*(z-originZ)]
export const nearLynn=(x,z,r=0)=>x> -6263-r&&x< -5386+r&&z>5545-r&&z<5874+r

// [chainage, north lip, south lip, north pavement, south pavement,
// track] measured on the intact approaches. Small cant changes along
// the surface roads are kept even above the covered section.
const levels=[
  [-484,-7.53,-18.21,15.11,15.42,13.69],
  [-474.496,-7.85,-18.26,14.94,15.42,13.51],
  [-460,-8.36,-18.33,14.56,15.42,13.23],
  [-442,-8.88,-18.41,15.26,16.36,12.84],
  [-420,-8.62,-18.49,15.44,16.35,12.4],
  [-406,-8.69,-18.55,15.71,16.11,12.13],
  [-390,-8.34,-18.61,16.14,15.92,11.84],
  [-375,-8.02,-18.67,16.48,15.96,11.52],
  [-353,-7.54,-18.75,16.33,15.97,11.09],
  [-335,-7.15,-18.83,16.19,16.03,10.74],
  [-314,-6.69,-18.92,16.16,16.04,10.32],
  [-294,-6.27,-19,16.19,16.03,9.965],
  [-275,-5.19,-17.77,16.05,15.98,9.64],
  [-258.3,-4.36,-15.32,15.99,15.95,9.301],
  [-254.8,-4.25,-16.79,15.99,15.95,9.242],
  [-238.38,-3.76,-16.57,16.03,15.97,9.018],
  [-227,-2.33,-17.63,16.14,16.04,8.96],
  [-218,-.26,-19.6,16.16,16.09,8.899],
  [-200,0,-19.34,16.09,16.18,8.824],
  [-177,0,-18.59,15.94,16.21,8.73],
  [-155,0,-17.82,15.74,16.18,8.636],
  [-132.52,-.02,-17.06,15.58,15.98,8.54],
  [-104,0,-16.49,15.631,15.54,8.424],
  [-82,0,-16.07,15.61,15.35,8.339],
  [-55.64,0,-15.55,15.43,15.38,8.234],
  [-32,0,-15.09,15.37,15.48,8.14],
  [0,0,-14.46,15.44,15.49,8.012],
  [18.87,.02,-14.09,15.4,15.37,7.94],
  [35,-1.08,-14.71,15.28,15.02,7.88],
  [44,-1.65,-15.04,15.22,14.86,7.85],
  [57.05,-2.43,-15.48,14.99,14.16,7.802],
  [59.38,-.83,-15.48,14.97,13.96,7.795],
  [64.72,-.01,-15.48,14.86,13.47,7.784],
  [78,-.77,-15.46,14.62,12.68,7.75],
  [96,-1.79,-15.43,14.17,12.98,7.718],
  [120,-3.16,-15.4,13.68,13.45,7.62],
  [139.97,-4.3,-15.43,13.32,14.19,7.52],
  [172.13,-6.13,-15.6,13.06,14.15,7.43],
  [190,-7.15,-16.37,13.35,13.83,7.37],
  [209.54,-8.26,-17.29,14.16,14.21,7.306],
  [224.73,-9.17,-18.69,14.04,14.27,7.274],
  [240,-10.08,-20.29,12.54,13.24,7.36],
  [250,-10.67,-21.27,11.51,12.87,7.43],
  [270.66,-11.86,-23.33,11.46,12.6,7.58],
  [294.33,-14.84,-26.03,10.26,12.62,7.74],
  [312.1,-17.05,-28.63,9.99,12.59,7.88],
  [318.57,-17.87,-29.66,10.22,12.63,7.93],
  [330.05,-20.1,-31.5,10.37,12.69,8.01],
  [349.14,-23.81,-35.29,10.76,12.53,8.13],
  [361.74,-26.26,-38.62,10.62,12.14,8.22],
  [383.08,-31.75,-44.26,9.85,10.91,8.37],
  [389.963,-33.89,-46.22,9.6,10.21,8.44],
  [396,-35.78,-47.93,9.37,9.59,8.51],
  [403.5,-38.03,-50.24,9.07,8.97,8.64]
]
export const windows=[
  [-483.811,-294.034],[-258.324,-238.381],[-132.517,18.841],[57.046,209.575],[224.794,403.283]
]
// A separate opening under the hall permits walking from the upper
// concourse down to the same platform as the eastern public entrance.
export const hallCut=[-202.21,-181.94,-6.72,-12.66]
export function trenchSection(u){
  let i=0,j=levels.length-1
  while(j>i+1){
    const k=(i+j)>>1
    if(levels[k][0]<=u)i=k
    else j=k
  }
  const a=levels[i],b=levels[j],t=unit((u-a[0])/(b[0]-a[0]))
  return {n:mix(a[1],b[1],t),s:mix(a[2],b[2],t),north:mix(a[3],b[3],t),
    south:mix(a[4],b[4],t),rail:mix(a[5],b[5],t)}
}
export const lynnTop=(p,v)=>mix(p.north,p.south,unit((p.n-v)/(p.n-p.s)))
const weight=u=>ease((u+483.811)/9.315)*ease((403.283-u)/13.32)
const inside=(u,v,p)=>{
  if(u>hallCut[0]&&u<hallCut[1])return v<hallCut[2]&&v>hallCut[3]
  return v<p.n&&v>p.s&&windows.some(w=>u>w[0]&&u<w[1])
}
export function inTrench(x,z){
  if(!nearLynn(x,z))return false
  const [u,v]=lynnLocal(x,z)
  return v<1&&v> -51&&inside(u,v,trenchSection(u))
}
export function lynnTerrain(x,z,h){
  if(!nearLynn(x,z))return h
  const [u,v]=lynnLocal(x,z)
  if(v>9||v< -60||u< -484||u>404)return h
  const p=trenchSection(u)
  const side=Math.max(v-p.n,p.s-v)
  if(side>=7.67)return h
  if(inside(u,v,p))return mix(h,p.rail-.19,weight(u))
  return mix(h,lynnTop(p,v),weight(u)*ease((7.67-side)/5.318))
}

export function replacesLine(sheet,path){
  const x=sheet.x+path[0]*.1,z=sheet.z+path[1]*.1
  if(!nearLynn(x,z))return false
  const [u,v]=lynnLocal(x,z),p=trenchSection(u)
  return u>=-485&&u<=405&&Math.min(Math.abs(p.n-v),Math.abs(p.s-v))<.942
}

// Connect the two grade levels across the exact sloped grid cuts.
// Transverse end sections carry the road deck only, leaving a clear
// view along the tracks under each bridge.
function opening(l,r,n,s,span){
  const row=[l,...(n?[]:levels.filter(p=>p[0]>l+.012&&p[0]<r-.012).map(p=>p[0])),r]
  const verts=[]
  for(const side of [1,-1]){
    const axis=side>0?row:[...row].reverse()
    for(const u of axis){
      const p=trenchSection(u),v=side>0?n??p.n:s??p.s
      const [x,z]=lynnPoint(u,v)
      verts.push({x,z,hi:lynnTop(p,v),lo:p.rail-.19,strength:weight(u)})
    }
  }
  let chain=0
  for(let i=0;i<verts.length;i++){
    const a=verts[i],b=verts[(i+1)%verts.length]
    const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
    const bridge=!!n||i===row.length-1||i===verts.length-1
    a.u=chain
    chain+=len
    span({a,b,dx,dz,len,nx:dz/len,nz:-dx/len,
      spec:bridge?'lynn-deck':'lynn',lynn:true,guard:false})
  }
  return verts
}
const cuts=[]
const openings=[...windows,hallCut].map(([l,r,n,s])=>opening(l,r,n,s,e=>cuts.push(e)))
export function lynnBanks(sheet,put){
  for(const e of cuts){
    const {a,b}=e
    if(Math.max(a.x,b.x)<sheet.x-10||Math.min(a.x,b.x)>sheet.x+1210)continue
    put(e)
  }
}

export function lynnPaving(g,b,finish=false){
  if(!nearLynn(b.cx,b.cz,b.size*.5+3))return
  g.save()
  if(!finish){
    g.transform(c,-s,-s,-c,originX,originZ)
    g.fillStyle='#00c400'
    g.fillRect(-260.28,-27.93,128.78,35.13)
    g.fillRect(-260.28,14.98,107.55,7.64)
    g.fillRect(-144.037,-19.496,176.2,5.47)
    g.fillRect(-142,-.941,175.621,3.938)
    g.fillRect(18.173,-16.796,18.069,18.808)
    g.fillRect(207.24,-19.125,20.672,14.118)
  }else{
    g.fillStyle='#00edff'
    for(const p of openings){
      g.beginPath()
      g.moveTo(p[0].x,p[0].z)
      for(let i=1;i<p.length;i++)g.lineTo(p[i].x,p[i].z)
      g.closePath()
      g.fill()
    }
  }
  g.restore()
}
