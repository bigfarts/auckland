// The packed sections have only static XYZ triples. Compute the same
// box centre and farthest-vertex radius as BufferGeometry while they
// are still with the worker. Transfer just 32 bytes per terrain sheet.
export function sphere(p){
  if(!p.length)return new Float64Array(4)
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity,a=Infinity,c=-Infinity
  for(let i=0;i<p.length;i+=3){
    l=Math.min(l,p[i]);r=Math.max(r,p[i])
    b=Math.min(b,p[i+1]);t=Math.max(t,p[i+1])
    a=Math.min(a,p[i+2]);c=Math.max(c,p[i+2])
  }
  const x=(l+r)*.5,y=(b+t)*.5,z=(a+c)*.5
  let radius=0
  for(let i=0;i<p.length;i+=3){
    const u=p[i]-x,v=p[i+1]-y,w=p[i+2]-z
    radius=Math.max(radius,u*u+v*v+w*w)
  }
  return new Float64Array([x,y,z,Math.sqrt(radius)])
}
