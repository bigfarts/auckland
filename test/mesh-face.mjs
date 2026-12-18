// node test/mesh-face.mjs
// Nested hooks can build other geometry before all four corners and the
// implicit UVs have been copied. Each worker must make the same batches.
import assert from 'node:assert/strict'
import {Worker,parentPort,workerData} from 'node:worker_threads'
import {createHash} from 'node:crypto'
import {Build,V} from '../src/mesh.js'

function sample(reenter){
  const main=new Build(null,{trim:{userData:{tile:2}},inset:{userData:{tile:3}}})
  const wrapped=Object.create(main)
  const other=new Build(null,main.mat)
  const nested=()=>wrapped.at(-1,5,.337,.479,()=>{
    wrapped.face('inset',0xbbeeff,[.8,.7,1],[1.6,.7,1],[1.6,.7,-1],[.8,.7,-1])
  })
  const separate=()=>other.at(3,.17,-1,-.33,()=>{
    other.face('inset',0x114488,[1,4,2],[-2,4,3],[3,1,8])
  })
  const outer=()=>main.at(13,1.5,-7,.051,()=>{
    if(!reenter){nested();separate()}
    const superVert=Build.prototype.vert
    let fired=false
    main.vert=function(...args){
      if(reenter&&!fired){
        fired=true
        nested()
        separate()
      }
      return superVert.apply(this,args)
    }
    main.face('trim',0x998877,[0,0,3],V(4,0,3),new Float32Array([4,6,3]),[0,6,3])
    delete main.vert
  })
  outer()
  const trim=main.batch('trim')
  assert.deepEqual(trim.u,[0,0,2,0,2,3,0,3])
  assert.deepEqual(trim.i,[0,1,2,0,2,3])
  // Neither a custom UV array nor a triangle may retain coordinates
  // from the previous face, including when Z is omitted.
  main.face('trim',0x103050,[0,0],[2,0],[2,2],null,[.1,.3,.4,.5,.6,.8])
  main.face('trim',0x704020,[0,0],[1,0],[1,1])
  assert.deepEqual(trim.p.slice(-9),[0,0,0,1,0,0,1,1,0])
  assert.deepEqual(trim.u.slice(-6),[0,0,.5,0,.5,Math.SQRT1_2])
  return [trim,main.batch('inset'),other.batch('inset')]
}
const expected=sample(false)
const actual=sample(true)
assert.deepEqual(actual,expected)
const hash=createHash('sha256').update(JSON.stringify(actual)).digest('hex')
if(workerData?.meshFace)parentPort.postMessage(hash)
else{
  const run=()=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:{meshFace:true}})
    worker.once('message',resolve)
    worker.once('error',reject)
  })
  assert.deepEqual(await Promise.all([run(),run()]),[hash,hash])
  console.log('Face hooks, mixed inputs and two independent workers passed')
}
