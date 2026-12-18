// node test/outlook-ranges.mjs
// Exercise the actual worker transfer and Three callbacks without a renderer.
// Check the side planes independently using all eight corners of each box.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../vendor/three/three.module.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {envelopeMesh,townMaterial} from '../src/auckland/outlook-town.js'

let result
globalThis.self={postMessage(data,transfer){
  assert(!data.error,data.error)
  result=structuredClone(data,{transfer})
  assert(transfer.every(b=>!b.byteLength))
}}
await import('../src/auckland/outlook-worker.js')
const root=new T.Group(),[x0,z0]=toVilla(0,0)
root.position.set(x0,-home.alt,z0)
root.rotation.y=-home.angle
const material=townMaterial({sunlight:{value:new T.Vector3(.31,.73,.42).normalize()}})
const report={pages:0,faces:0,groups:0,views:0,rejected:0}
for(const id of ['skyline','-1_-1','0_0','3_10','9_12','14_23']){
  const wide=id==='skyline',file=wide?id:'outlook/'+id
  const text=readFileSync(new URL('../Auckland-data/'+file+'.js',import.meta.url),'utf8')
  const raw=gunzipSync(Buffer.from(text.split('"')[3],'base64'))
  self.onmessage({data:{id,raw}})
  const {city,i,j}=result
  const {position,index,ranges}=city
  const reference=outlook(raw,wide).city
  for(const key in reference)if(key!=='index')assert.deepEqual(city[key],reference[key])
  const mesh=envelopeMesh(result,material),g=mesh.geometry
  const sphere=g.boundingSphere
  g.computeBoundingSphere()
  assert.deepEqual(sphere,g.boundingSphere)
  report.pages++
  report.faces+=index.length/3
  if(!ranges||wide)assert.deepEqual(index,reference.index)
  if(!ranges)continue
  report.groups+=ranges.length/8
  // Every triangle remains present exactly once with the same winding.
  const keys=indices=>{
    const a=[]
    for(let n=0;n<indices.length;n+=3)a.push(indices[n]+','+indices[n+1]+','+indices[n+2])
    return a.sort()
  }
  if(!wide)assert.deepEqual(keys(index),keys(reference.index))
  let prev=0
  for(let t=0;t<ranges.length;t+=8){
    assert.equal(ranges[t],prev)
    const end=ranges[t+1]
    assert(end>prev&&end%3===0)
    for(;prev<end;prev++)for(let k=0;k<3;k++){
      const value=position[3*index[prev]+k]
      assert(value>=ranges[t+2+k]&&value<=ranges[t+5+k])
    }
  }
  assert.equal(prev,index.length)
  root.add(mesh)
  const caster=new T.Mesh(g,material)
  for(let n=0;n<18;n++){
    const camera=new T.PerspectiveCamera(54,16/9,.08,27000)
    camera.position.set(wide?-458:1200*i+190,n%2?39:-39,wide?-3346:1200*j+730)
    camera.rotation.set(-.1,n*Math.PI/8,0,'YXZ')
    if(n>=16)camera.setViewOffset(1900,960,113,51,720,436)
    root.add(camera);root.updateMatrixWorld(true)
    camera.projectionMatrix.elements[8]+=n*.00031
    mesh.onBeforeRender(null,null,camera)
    const {start,count}=g.drawRange
    mesh.onAfterRender()
    assert.deepEqual(caster.geometry.drawRange,{start:0,count:Infinity})
    assert(start%3===0&&count%3===0&&start+count<=index.length)
    const m=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld)
    for(let t=0;t<ranges.length;t+=8){
      const a=ranges[t],b=ranges[t+1]
      if(a>=start&&b<=start+count)continue
      assert(a>=start+count||b<=start)
      let sides=15
      for(let v=0;v<8;v++){
        const x=ranges[t+(v&1?5:2)],z=ranges[t+(v&4?7:4)]
        const y=v&2?ranges[t+6]:ranges[t+3]-18/mesh.scale.y
        const p=new T.Vector4(x,y,z,1).applyMatrix4(m)
        sides&=(p.x<-p.w?1:0)|(p.x>p.w?2:0)|(p.y<-p.w?4:0)|(p.y>p.w?8:0)
      }
      assert(sides,'Visible faces dropped in '+id)
      report.rejected+=(b-a)/3
    }
    report.views++
    root.remove(camera)
  }
  root.remove(mesh)
  g.dispose()
}
assert(report.rejected&&report.views>18)
console.log(report)
