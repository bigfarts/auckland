// A first-floor door left behind would put the bottom of its glass very
// close to the old cantilever. Compare the actual detailed wall batches,
// including transforms inside each stepped wing.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {Capture,sill} from './balcony-capture.mjs'
import {homes} from '../src/auckland/homes.js'
import {pathBounds} from '../src/auckland/world.js'
import {stripClearances} from '../src/auckland/architecture-balcony-strips.js'
import {slopePages} from '../src/auckland/architecture-shared-slope.js'

const {world,get,area}=district()
function obstruction(probe,[x,z,y,nx,nz,w]){
  // The opaque deck is also the shadow caster. Intersect the real
  // meshes inside the slab, clear of trim at the walls and edges.
  let hits=0
  for(const u of [-.32,0,.32])for(const d of [.42,.88]){
    let occupied=false
    probe(x+u*w*nz+d*nx,z-u*w*nx+d*nz,(_,h)=>{
      if(h>y-.21&&h<y+.05)occupied=true
    })
    if(occupied)hits++
  }
  return hits
}
let count=0,rays=0,lo=Infinity,hi=-Infinity
for(const [key,page] of Object.entries(slopePages)){
  const s=get(key)
  for(const [,homesOnSite] of page.slice(2))for(const [id] of homesOnSite){
    const code=stripClearances.get(id)
    if(!code)continue
    const r=s.b.find(row=>row[0]===id),{x,z}=pathBounds(r[1],.1,s.x,s.z)
    area(x,z,180)
    const draw=level=>{
      const block=new Capture(world,x-.01,z-.01,.02,level,1)
      homes(block)
      return block
    }
    for(const level of [0,1]){
      stripClearances.delete(id)
      let before
      try{before=draw(level)}finally{stripClearances.set(id,code)}
      const after=draw(level)
      const prior=districtHeights([before]),current=districtHeights([after])
      for(const span of code.slice(3)){
        const old=before.frame.get(span)
        assert(old&&!after.frame.has(span))
        const door=sill(before,old),window=sill(after,old)
        assert(door<.12&&window>.42&&window<1.35,'Sill '+[id,level,door,window])
        assert.equal(obstruction(prior,old),6)
        assert.equal(obstruction(current,old),0,'Shadow caster '+[id,level])
        rays+=6
        lo=Math.min(lo,window)
        hi=Math.max(hi,window)
        count++
      }
      assert.deepEqual(before.obstacles,after.obstacles)
      assert.deepEqual(before.labels,after.labels)
    }
  }
}
assert(count>=14)
console.log({spans:count,rays,lo,hi})
