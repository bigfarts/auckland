// A threshold can have bare soil in its paint mask. Keep just the
// upward faces at the height of the verge, before the plants arrive.
// The surface grid screens out upper storeys. The grass pass checks
// the height again against the actual terrain triangle under each root.
import {surfaceAt} from './archive.js'
const finishes=['paint','plaster','aggregate','archAisle','path','kerb','joinery','metal','homeBrick']

export function groundSlabs(b){
  if(b.level||!b.quality)return
  const out=[]
  const tile=b.region.at(b.cx,b.cz)
  function at(x,z){
    const s=tile&&x>=tile.x&&z>=tile.z&&x<tile.x+1200&&z<tile.z+1200?tile:b.region.at(x,z)
    return surfaceAt(s,x,z)+.132
  }
  for(const name of finishes){
    const batch=b.batches.get(name)
    if(!batch)continue
    const {p,n,i}=batch
    for(let j=0;j<i.length;j+=3){
      const a=i[j]*3
      if(n[a+1]<.89)continue
      const c=i[j+1]*3,d=i[j+2]*3
      if(n[c+1]<.89||n[d+1]<.89)continue
      const x=p[a],z=p[a+2],u=p[c]-x,v=p[c+2]-z,s=p[d]-x,t=p[d+2]-z
      const det=v*s-u*t
      // Skip pinheads, house fixings and the thin caps of rails.
      if(det<.063||det>425||det*det<.0064*Math.max(s*s+t*t,u*u+v*v,(s-u)**2+(t-v)**2))continue
      const h=p[c+1]-p[a+1],k=p[d+1]-p[a+1]
      const sx=(k*v-h*t)/det,sz=(h*s-k*u)/det
      // Build.face writes two triangles sharing a diagonal. On a
      // crossfall their grades can differ. Only pack a shared plane
      // when the fourth corner agrees to within three millimetres.
      let e=a
      if(i[j]===i[j+3]&&i[j+2]===i[j+4]){
        const q=i[j+5]*3,rise=sx*(p[q]-x)+sz*(p[q+2]-z)
        if(n[q+1]>=.89&&Math.abs(p[q+1]-p[a+1]-rise)<.003){
          e=q
          j+=3
        }
      }
      const gap=(p[a+1]+p[d+1])*.5-at(b.ox+x+.5*s,b.oz+z+.5*t)
      if(gap<-.063||gap>.215){
        if(gap<-.38||gap>.48)continue
        const near=k=>{
          const h=p[k+1]-at(b.ox+p[k],b.oz+p[k+2])
          return h>=-.063&&h<=.215
        }
        if(!near(a)&&!near(c)&&!near(d)&&!near(e))continue
      }
      out.push(x,z,p[c],p[c+2],p[d],p[d+2],p[e],p[e+2],p[a+1]-.132,sx,sz)
    }
  }
  if(out.length)return Float32Array.from(out)
}
