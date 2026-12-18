// Geometry and seeded randomness used by the terrain and waterfront
// workers. These helpers do not need to load Region or the survey.
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const mix=(a,b,f)=>a+(b-a)*f
export function hash(x,z=0,seed=1){
  let h=Math.imul((x*53)|0,0x1b873593)^Math.imul((z*53)|0,0x85ebca6b)^seed
  h=Math.imul(h^(h>>>16),0x7feb352d)
  h=Math.imul(h^(h>>>15),0x846ca68b)
  return (h^(h>>>16))>>>0
}
export const noise=(x,z,seed)=>hash(x,z,seed)/4294967296
export function pathBounds(path,factor=1,ox=0,oz=0){
  let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity
  for(let i=0;i<path.length;i+=2){
    const x=path[i]*factor+ox,z=path[i+1]*factor+oz
    a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)
  }
  return {a,b,c,d,x:(a+c)*.5,z:(b+d)*.5}
}
export function within(path,x,z,scale=1){
  let inside=false
  for(let i=0,j=path.length-2;i<path.length;j=i,i+=2){
    const a=path[i+1]*scale,b=path[j+1]*scale
    if((a>z)!==(b>z)&&x<scale*(path[i]+(path[j]-path[i])*(z-a)/(b-a)))inside=!inside
  }
  return inside
}
export function nearSegment(x,z,ax,az,bx,bz){
  let dx=bx-ax,dz=bz-az
  const l=dx*dx+dz*dz,k=l?clamp(((x-ax)*dx+(z-az)*dz)/l,0,1):0
  dx=x-ax-dx*k;dz=z-az-dz*k
  return dx*dx+dz*dz
}
export function yawTo(dx,dz){return Math.atan2(-dx,-dz)}
export function jitterSeed(id){
  let state=id>>>0
  return (a=0,b=1)=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return a+(b-a)*state/4294967296
  }
}
