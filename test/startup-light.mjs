// Run the real survey fan-out and lighting failure path. No browser,
// network, renderer or worker thread is needed.
import assert from 'node:assert/strict'
import {Stream} from '../src/auckland/stream.js'
import {Radiance} from '../src/auckland/radiance.js'

class Worker {
  messages=[]
  postMessage(data,transfer){
    this.messages.push(structuredClone(data,{transfer}))
  }
  terminate(){assert.ok(!this.stopped);this.stopped=true}
  tasks(){return this.messages.map(m=>m.task)}
}
const sky={image:{width:1,height:1,data:new Uint16Array(4)}}
function view(){
  const light={value:{x:1,y:1,z:1}}
  return {info:{},overview:{solarFlux:light,diffuseFlux:light,weatherMode:{value:0},nightLevel:{value:0}},
    scene:{children:[{renderOrder:100,material:{uniforms:{sky:{value:sky}}}}]},
    renderer:{getContext:()=>({getParameter:()=>512})}}
}

async function trial(mode){
  const tiles=new Map(),listeners=new Set(),archive={tiles,listeners,retain:()=>tiles.clear()}
  const stream=new Stream(1,archive,[new Worker(),new Worker()])
  const arrive=key=>{
    const s={heights:new Int16Array(4),gradeData:new Int16Array(8),parcels:new Uint8Array(2),pasture:new Uint8Array(4)}
    tiles.set(key,s)
    for(const send of listeners)send(s)
  }
  const network=Promise.withResolvers()
  globalThis.fetch=()=>network.promise
  const light=stream.light=new Radiance(view(),archive,0,new URLSearchParams())
  const worker=light.worker
  const both=[light.update(0,0,1,true),light.update(60,0,1,true)]
  arrive('0_0')
  assert.deepEqual(worker.tasks(),['insert'])
  assert.equal(worker.messages[0].parcels,null)
  const original=stream.workers[0]
  original.onerror({preventDefault(){}})
  assert.ok(original.stopped)
  assert.deepEqual(stream.channels,[...stream.workers,worker])
  let reads=0
  if(mode==='early')worker.onerror({message:'early'})
  network.resolve({ok:mode!=='missing',async arrayBuffer(){
    reads++
    if(mode==='body')worker.onerror({message:'body'})
    return Uint8Array.of(0,97,115,109,1,0,0,0).buffer
  }})
  await light.setup
  if(mode==='running'){
    assert.deepEqual(worker.tasks(),['insert','setup','light'])
    worker.onmessage({data:{error:'running'}})
  }
  assert.equal(reads,Number(mode==='running'||mode==='body'))
  assert.equal(light.worker,null)
  assert.ok(worker.stopped)
  await Promise.all(both)
  const reason=light.stats.error
  worker.onerror({message:'later event'})
  assert.equal(light.stats.error,reason)
  stream.retain(0,0)
  arrive('1_0')
  assert.deepEqual(worker.tasks(),mode==='running'?['insert','setup','light']:['insert'])
  for(const live of stream.workers){
    assert.deepEqual(live.tasks(),['bridges','insert','free','insert'])
    assert.equal(live.messages[3].pasture.byteLength,4)
  }
}

const {Worker:prev,window,fetch}=globalThis
const warn=console.warn,warnings=[]
try{
  globalThis.window={localAssets:{'light/diffuse.wasm':'blob:trial'}}
  globalThis.Worker=Worker
  console.warn=(...args)=>warnings.push(args)
  for(const mode of ['early','missing','body','running'])await trial(mode)
  assert.equal(warnings.length,4)
}finally{
  console.warn=warn
  globalThis.fetch=fetch
  if(prev===undefined)delete globalThis.Worker
  else globalThis.Worker=prev
  if(window===undefined)delete globalThis.window
  else globalThis.window=window
}
console.log('Survey delivery passed four lighting failure and mesh retry cases')
