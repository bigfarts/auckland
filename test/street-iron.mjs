// Render the two service castings in a local tangent frame and sample
// the triangles on sloped seal. Include outer districts whose survey
// coordinates would be too coarse in absolute float32 world space.
import assert from 'node:assert/strict'
import {District} from '../src/auckland/batch.js'
import {serviceCover} from '../src/auckland/streetscape-iron.js'
import {districtHeights} from './district-heights.mjs'

let covers=0,rays=0
for(const [x,z] of [[-23.444,8.86],[39713.254,-29313.83],[-23818.4,34081.7]]){
  for(const quality of [0,1,2])for(const angle of [0,.764,2.946])for(const foot of [true,false]){
    const h=(a,c)=>61.59+.072*(c-z)-.18*(a-x)
    const b=new District({terrain:h},Math.floor(x/120)*120,Math.floor(z/120)*120,120,0,quality)
    const tx=Math.cos(angle),tz=Math.sin(angle)
    serviceCover(b,h,x,z,tx,tz,foot)
    let triangles=0
    for(const [id,g] of b.batches){
      assert(['kerb','metal','iron'].includes(id))
      triangles+=g.i.length/3
      for(let j=0;j<g.p.length;j+=3){
        const a=g.p[j]+b.ox,c=g.p[j+2]+b.oz
        assert(g.n[j+1]>.22,'back-facing or degenerate surface')
        assert(Math.hypot(a-x,c-z)<(foot?.291:.384),'outside flange clearance')
        const level=g.p[j+1]-h(a,c)-(foot?.132:0)
        assert(level>.0029&&level<.0124)
      }
    }
    assert(triangles<(foot?100:1090))
    const trace=districtHeights([b])
    for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
      const u=i*(foot?.018:.033),v=j*(foot?.016:.033)
      if(!foot&&Math.hypot(u,v)>.34)continue
      const a=x+tx*u+tz*v,c=z+tz*u-tx*v
      let hit=false
      trace(a,c,(_,height)=>{
        hit=true
        assert(height>h(a,c)+(foot?.132:0))
      })
      assert(hit,'unsealed opening across the casting')
      rays++
    }
    covers++
  }
}
const b=new District({},0,0,120,0,1)
serviceCover(b,x=>x<50?0:.132,50,49,1,0,false)
assert.equal(b.batches.size,0,'cover on a kerb')
console.log({covers,rays})
