// node test/vegetation-pack.mjs
// Compare the walking mesh writer with ordinary Surface packing. Tiny
// reserves force growth after a partially written shoot and UV edits.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {DenseLeaves,Surface,foldedSpray,vec,tint} from '../src/auckland/vegetation-geometry.js'
import {needleSpray} from '../src/auckland/vegetation-conifers.js'
import {treeFern} from '../src/auckland/vegetation-fern.js'

let bytes=0
function compare(a,b){
  assert.deepEqual(a.boundingSphere,b.boundingSphere)
  assert.deepEqual(Object.keys(a.attributes),Object.keys(b.attributes))
  for(const key of [...Object.keys(a.attributes),'index']){
    const [x,y]=[a,b].map(g=>key==='index'?g.index:g.attributes[key])
    assert.equal(x.itemSize,y.itemSize,key)
    assert.equal(x.normalized,y.normalized,key)
    assert.equal(x.array.constructor,y.array.constructor,key)
    assert.equal(y.array.buffer.byteLength,y.array.byteLength,'unused staging data in '+key)
    assert(Buffer.from(x.array.buffer).equals(Buffer.from(y.array.buffer)),key+' must match byte for byte')
    bytes+=x.array.byteLength
  }
}
for(const mamaku of [true,false]){
  const standard=new Surface(),dense=new DenseLeaves(7)
  for(const g of [standard,dense])treeFern(g,new Surface(),0,mamaku)
  const expected=standard.geometry()
  assert(expected.index.array instanceof Uint32Array)
  compare(expected,dense.geometry())
}

for(const size of [3,4]){
  const standard=new Surface(),dense=new DenseLeaves(3,size),roots=[]
  for(let j=0;j<31;j++){
    const start=standard.p.length,o=vec(.9*j,1.1111111,3.5)
    const a={o,u:vec(1,0,0),v:vec(0,0,1),detail:j%3!==0,shade:j%2,tuft:j%5===0}
    for(const g of [standard,dense]){
      if(size===3)needleSpray(g,a,o,1.2,tint(0xa0cc95),0)
      else foldedSpray(g,o,a.u,a.v,.53,1.37,tint(0xc0d8e5),0,j%3)
      g.uv[start/3*2]+=.4173
      for(let i=start+1;i<g.p.length;i+=3)g.p[i]+=.06123
    }
    for(let i=start;i<standard.p.length;i+=3){
      if(size===3&&!a.detail)roots.push(...standard.p.slice(i,i+3))
      else roots.push(o.x,o.y,o.z)
      if(size===4)roots.push(+a.detail)
    }
    dense.anchor(start,a)
  }
  const expected=standard.geometry(),actual=dense.geometry()
  expected.setAttribute('shootRoot',new T.Float32BufferAttribute(roots,size))
  actual.setAttribute('shootRoot',dense.shootRoots())
  assert(expected.index.array instanceof Uint16Array)
  compare(expected,actual)
}
console.log('Ferns and shoots match ordinary surface packing across',bytes,'bytes')
