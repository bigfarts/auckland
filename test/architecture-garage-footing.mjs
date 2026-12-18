// Single-sided paint needs outward-facing concrete on both sides of a
// sloping garage apron. Test the emitted triangles, including the lower
// detail apron used across the neighbouring block.
import assert from 'node:assert/strict'
import {Vector3,Ray} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {homes} from '../src/auckland/homes.js'

const {world,area}=district()
const A=new Vector3(),B=new Vector3(),C=new Vector3(),hit=new Vector3()
const missing=[]
let tested=0,exposed=0
for(const [id,x,z] of [
  [4151339,9353.7,12843.7],[3998139,4779.05,3006.5],[3982442,8367,1025.8],
  [3928249,3164.7,388.25],[3925635,886.75,2070.25],[3872522,-1688.95,-10524.8],
  [3845903,-2044.45,-7102.1],[3790194,-2976.25,-7592]
]){
  area(x,z,210)
  const m=[...world.houses(x,z,5)].find(q=>q.id===id)
  assert(m)
  const f=frontage({region:world},m)
  const {front:e,garage:g}=f
  assert(g&&!g.service)
  for(const level of [0,1]){
    const b=new District(world,m.x-.005,m.z-.005,.01,level,1)
    homes(b)
    const {parts}=b.finish()
    for(const sign of [-1,1]){
      const u=g.t+sign*(g.w+.121)*.5
      const point=v=>[e.cx+e.nz*u+e.nx*v,e.cz-e.nx*u+e.nz*v]
      const [px,pz]=point(.36)
      const inner=m.r[2]*.1+g.y+.043
      const outer=b.ground(...point(1.093))+.148
      const y=inner+(outer-inner)*(.36+.214)/1.307-.067
      if(y>groundAt(b,px,pz)+.132)exposed++
      const axis=new Vector3(sign*e.nz,0,-sign*e.nx)
      const origin=new Vector3(px-b.ox,y,pz-b.oz).addScaledVector(axis,.16)
      const ray=new Ray(origin,axis.negate())
      let reaches=false
      for(const {id:name,p,i} of parts){
        if(name!=='paint')continue
        for(let j=0;j<i.length;j+=3){
          A.fromArray(p,i[j]*3)
          B.fromArray(p,i[j+1]*3)
          C.fromArray(p,i[j+2]*3)
          if(ray.intersectTriangle(A,B,C,true,hit)&&Math.abs(origin.distanceTo(hit)-.16)<.001){
            reaches=true
            break
          }
        }
      }
      tested++
      if(!reaches)missing.push([id,level,sign])
    }
  }
}
assert.deepEqual(missing,[])
assert(exposed>=8)
console.log({tested,exposed})
