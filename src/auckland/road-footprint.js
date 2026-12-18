// Signed distance to the same polygon used for the road surface and
// physical kerb, including fillets, medians, cul-de-sacs and traffic islands.
// Every sheet includes a full 8 m collar beyond the visible seam.
import {puhiRings} from './maungawhau-court-plan.js'
const cache=new WeakMap()
const band=15,collar=7.99,n=1200/band
function sections(sheet){
  let index=cache.get(sheet)
  if(index)return index
  index=Array.from({length:n},()=>[])
  for(const polygon of puhiRings(sheet))for(const ring of polygon){
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const ax=ring[j]*.02,az=ring[j+1]*.02,bx=ring[i]*.02,bz=ring[i+1]*.02
      const dx=bx-ax,dz=bz-az
      if(!dx&&!dz)continue
      const a=Math.max(0,Math.floor((Math.min(az,bz)-collar)/band))
      const b=Math.min(n-1,Math.floor((Math.max(az,bz)+collar)/band))
      for(let k=a;k<=b;k++)index[k].push(ax,az,bx,bz,1/(dx*dx+dz*dz))
    }
  }
  for(let k=0;k<n;k++)index[k]=new Float32Array(index[k])
  cache.set(sheet,index)
  return index
}
// Positive on the verge, negative on the carriageway. Saturates at the
// requested radius, or just inside the sheet collar for a wider query.
export function sealDistance(region,x,z,radius=2){
  const s=region.at(x,z)
  radius=Math.min(radius,collar)
  if(!s?.c?.length)return radius
  x-=s.x
  z-=s.z
  const edges=sections(s)[Math.min(n-1,Math.max(0,Math.floor(z/band)))]
  let inside=false,best=radius*radius
  for(let i=0;i<edges.length;i+=5){
    const u=edges[i]-x,v=edges[i+1]-z,a=edges[i+2]-x,b=edges[i+3]-z
    if(u< -radius&&a< -radius)continue
    if((v>0)!==(b>0)&&u>v*(a-u)/(b-v))inside=!inside
    if(u>radius&&a>radius||v>radius&&b>radius||v< -radius&&b< -radius)continue
    const dx=a-u,dz=b-v
    const t=Math.max(0,Math.min(1,-(u*dx+v*dz)*edges[i+4]))
    const cost=(u+t*dx)**2+(v+t*dz)**2
    if(cost<best)best=cost
  }
  return (inside?-1:1)*Math.sqrt(best)
}
