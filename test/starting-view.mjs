// Exercise the Pages texture handoff without a WebGPU device or network.
import assert from 'node:assert/strict'
import {requestedQuality,surfaceLoader} from '../src/starting-view.js'

let coarse=true
globalThis.matchMedia=query=>{
  assert.equal(query,'(pointer:coarse)')
  return {matches:coarse}
}
const levels=q=>requestedQuality(new URLSearchParams(q))
assert.deepEqual(['','q=2','q=1','q=0','q=3'].map(levels),[0,2,1,0,0])
coarse=false
assert.deepEqual(['','q=2','q=0','q=3'].map(levels),[1,2,0,1])

function probe(){
  const requests=[],added=[],events=[]
  const scene={add:sky=>added.push(sky)}
  const loader=surfaceLoader((quality,tick,relief)=>new Promise((resolve,reject)=>{
    const mat={quality,relief},sky={id:requests.length}
    requests.push({mat,sky,tick,reject,done:()=>resolve({sky,mat})})
  }))
  return {
    requests,added,events,
    begin:(q='')=>loader.prepareMaterials(new URLSearchParams(q)),
    finish:(level=1,relief=true)=>loader.materials(scene,level,n=>events.push(n),relief)
  }
}
for(const mode of ['early','late','complete']){
  const {begin,finish,requests,events,added}=probe()
  let job
  if(mode==='late')job=finish()
  begin()
  begin()
  assert.equal(requests.length,1)
  const load=requests[0]
  load.tick(1)
  load.tick(2)
  if(mode==='complete')load.done()
  await Promise.resolve()
  assert.deepEqual(added,[])
  job??=finish()
  if(mode!=='complete')load.tick(3)
  load.done()
  assert.equal(await job,load.mat)
  assert.deepEqual(added,[load.sky])
  assert.deepEqual(events,mode==='late'?[1,2,3]:mode==='complete'?[2]:[2,3])
  begin()
  assert.equal(requests.length,1)
}
for(const setup of ['q=2','relief=0','discard']){
  const {begin,finish,requests,events,added}=probe()
  const discard=begin(setup)
  if(setup==='discard')discard()
  const result=finish()
  assert.equal(requests.length,2)
  requests[0].tick(8)
  requests[0].done()
  requests[1].tick(1)
  requests[1].done()
  assert.deepEqual(await result,{quality:1,relief:true})
  assert.deepEqual(added,[requests[1].sky])
  assert.deepEqual(events,[1])
}

const {begin,finish,requests,added}=probe()
begin('q=0&relief=0')
assert.deepEqual(requests[0].mat,{quality:0,relief:false})
requests[0].reject(Error('Interrupted image'))
await new Promise(resolve=>setImmediate(resolve))
await assert.rejects(finish(0,false),/Interrupted image/)
assert.equal(requests.length,1)
assert.deepEqual(added,[])
console.log('Surface loading order, delivery, cancellation, errors and detail selection passed')
