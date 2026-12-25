import assert from 'node:assert/strict'
import {stackCover} from '../src/auckland/architecture-stack-covers.js'

// Check the emitted skirt on simple and stepped roofs. Pass the absolute
// roof elevation so each folded corner is checked on its own plane.
export function checkFlashing(m,b,parts,roof){
  const {r,s}=m,detail=b.level
  const [,i,j,,,rise]=r[13]
  const x=s.x+.1*i,z=s.z+.1*j,y=roof(x,z)
  const kind=stackCover(m,x,z)?.kind
  let cap=false
  const apron=new Set(),knee=new Set()
  for(const {p,id}of parts)for(let k=0;k<p.length;k+=3){
    const dx=p[k]+b.ox-x,dz=p[k+2]+b.oz-z
    const radius=Math.hypot(dx,dz)
    if(radius>.77)continue
    const h=p[k+1]-y
    if(radius<.56&&Math.abs(h-rise*.1)<.023)cap=true
    // The folded apron has an open centre occupied by the shaft.
    // Both rectangular rings follow the local pitch at each corner.
    // The seam, ridge and shaft trim can share the same height and
    // radius as a knee vertex. Only the two plaster bands form the boot.
    if(detail===2||id!=='plaster')continue
    const off=p[k+1]-roof(x+dx,z+dz)
    const key=Math.round(dx*1000)+','+Math.round(dz*1000)
    const ring=(u,v)=>Math.abs(radius-Math.hypot(u,v))<.001
    if(Math.abs(off-.008)<.001&&(ring(.583,.476)||ring(.261,.261)))apron.add(key)
    if(Math.abs(off-.024)<.001&&(ring(.4535,.3575)||ring(.149,.149)))knee.add(key)
  }
  if(kind!=='clear')assert(cap,'missing measured shaft '+[r[0],detail])
  if(detail<2&&!['clear','pin','aerial'].includes(kind)){
    assert.equal(apron.size,4,'flashing apron '+[r[0],detail])
    assert.equal(knee.size,4,'flashing knee '+[r[0],detail])
  }
}
