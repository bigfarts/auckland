// Vertical ray test against the actual streamed batches, in regional
// metres. Keep both faces to catch obstructions as well as support.
import assert from 'node:assert/strict'

export function districtHeights(blocks){
  const triangles=[]
  for(const b of blocks){
    const x=b.ox,z=b.oz
    for(const [material,g] of b.batches){
      assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite)&&g.u.every(Number.isFinite))
      for(let i=0;i<g.i.length;i+=3){
        const [a,c,d]=[0,1,2].map(k=>{
          const n=g.i[i+k]*3
          return [g.p[n]+x,g.p[n+2]+z,g.p[n+1]]
        })
        const x1=c[0]-a[0],x2=d[0]-a[0],z1=c[1]-a[1],z2=d[1]-a[1]
        const det=x1*z2-x2*z1
        if(Math.abs(det)<1e-7)continue
        triangles.push({material,a,c,d,x1,x2,z1,z2,det,
          minX:Math.min(a[0],c[0],d[0]),maxX:Math.max(a[0],c[0],d[0]),
          minZ:Math.min(a[1],c[1],d[1]),maxZ:Math.max(a[1],c[1],d[1])})
      }
    }
  }
  return (x,z,fn)=>{
    for(const p of triangles){
      if(x<p.minX||x>p.maxX||z<p.minZ||z>p.maxZ)continue
      const u=x-p.a[0],v=z-p.a[1],s=(u*p.z2-v*p.x2)/p.det,t=(v*p.x1-u*p.z1)/p.det
      if(s<-.000001||t<-.000001||s+t>1.000001)continue
      fn(p.material,p.a[2]+(p.c[2]-p.a[2])*s+(p.d[2]-p.a[2])*t)
    }
  }
}
