// node test/pipe-seams.mjs
// District streams omit the two zero-area cap faces at each UV seam.
// Other builders retain the index counts used by baked light fields.
import assert from 'node:assert/strict'
import {District} from '../src/auckland/batch.js'
import {Build} from '../src/mesh.js'
import {Triangle,Vector3} from '../vendor/three/three.module.js'

let removed=0,checked=0
const district=new District(null,0,0,60,0,1)
const original=new Build(null,district.mat)
for(const end of [[1.1,.4,3.5],[0,4,0],[0,0,-1.6],[-.6,-.11,.08]]){
  const axis=new Vector3(...end).normalize()
  for(const cap of [false,true])for(const sides of [3,4,5,6,7,8,12,16,28,48]){
    const source=original.batch('paint'),target=district.batch('paint')
    const start=source.p.length/3,a=source.i.length,b=target.i.length
    for(const builder of [original,district])builder.pipe([0,0,0],end,.074,0xa8a7a1,'paint',.036,sides,cap)
    const legacy=source.i.slice(a),kept=target.i.slice(b)
    const count=cap?4*sides-4:2*sides
    assert.equal(legacy.length,3*(count+(cap?2:0)))
    assert.equal(kept.length,3*count)
    assert.deepEqual(kept,legacy.slice(0,kept.length))
    for(let j=0;j<legacy.length;j+=3){
      const indices=legacy.slice(j,j+3)
      const t=new Triangle(...indices.map(k=>new Vector3().fromArray(target.p,3*k)))
      if(j>=kept.length){
        assert(t.getArea()<1e-15,'cap seam removed a real face')
        removed++
        continue
      }
      assert(t.getArea()>1e-9,'duplicate index in pipe')
      if(indices.every(i=>(i-start)%2===0))assert(t.getNormal(new Vector3()).dot(axis)<-.9999)
      if(indices.every(i=>(i-start)%2===1))assert(t.getNormal(new Vector3()).dot(axis)>.9999)
      checked++
    }
  }
}
// UV seams, normals and offsets to subsequent members remain identical.
for(const field of ['p','n','c','u'])assert.deepEqual(original.batch('paint')[field],district.batch('paint')[field])
assert.equal(removed,80)
console.log(checked+' retained faces, '+removed+' duplicate triangles removed')
