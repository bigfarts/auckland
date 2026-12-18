// The terrain and skyline workers transfer sphere data alongside their
// packed vertex arrays. Compare it with Three's default calculation.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../vendor/three/three.module.js'

let packet
globalThis.self={postMessage(data,transfer){
  assert(!data.error,data.error)
  packet=structuredClone(data,{transfer})
  assert(transfer.every(b=>!b.byteLength))
}}
await import('../src/auckland/distance-worker.js')
let spheres=0,posts=0
function compare(position,bounds){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(position,3))
  g.computeBoundingSphere()
  const {center,radius}=g.boundingSphere
  assert.deepEqual([...bounds],[...center.toArray(),radius])
  spheres++
}
for(const id of ['freeways','distant','hills/0_0','-1_0','0_0','0_-1','2_3']){
  const key=id.includes('/')||!id.includes('_')?id:'landform/'+id
  const file=readFileSync(new URL('../Auckland-data/'+key+'.js',import.meta.url),'utf8')
  const raw=gunzipSync(Buffer.from(file.split('"')[3],'base64'))
  self.onmessage({data:{id,raw}})
  if(id==='freeways')continue
  assert.equal(packet.id,id)
  for(const {ground,express} of packet.layers){
    if(express)compare(express.points,express.bounds)
    if(!ground)continue
    const {position,colour,parent,n}=ground
    compare(position,ground.bounds)
    if(n!==101)continue
    assert.equal(parent.length,n*n*2)
    for(let k=0;k<n*n;k++){
      const odd=(k%n)&1,step=(Math.floor(k/n)&1)?n-odd:odd
      const a=k-step,b=k+step
      assert.equal(parent[2*k],Math.fround((position[a*3+1]+position[b*3+1])*.5))
      const canopy=j=>Math.min(15,colour[j*4+3]*.4)
      assert.equal(parent[2*k+1],Math.fround(.1985*(canopy(a)+canopy(b))))
      posts++
    }
  }
}
assert.ok(spheres>100&&posts>100000)
console.log({spheres,posts})
