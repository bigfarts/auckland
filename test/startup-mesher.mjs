// node test/startup-mesher.mjs
// Exercise the native entry and worker factory with deterministic import
// ordering. No network, service worker or GPU is needed for these races.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {startMeshers} from '../src/auckland/stream.js'

const script=readFileSync(new URL('../src/launch.js',import.meta.url),'utf8')
  .replaceAll('import(','load(')
const tick=()=>new Promise(done=>setImmediate(done))
const made=[]
let rejectAt=-1
class Worker {
  constructor(url,opts){
    if(made.length===rejectAt)throw Error('worker unavailable')
    assert.equal(url.href,new URL('../src/auckland/build-worker.js',import.meta.url).href)
    assert.deepEqual(opts,{type:'module'})
    made.push(this)
  }
  terminate(){assert(!this.closed);this.closed=true}
  postMessage(){assert.fail('survey sent before adoption')}
}
const trial=async mode=>{
  made.length=0
  const window=new EventTarget(),calls=[]
  const entry=Promise.withResolvers(),module=Promise.withResolvers()
  const factory=await import('../src/auckland/workers.js?trial='+mode)
  let released=0,device=false
  const modules={
    './source-connection.js':{prepareModules(){}},
    './webgpu/device.js':{reserveDevice:async()=>{
      if(mode==='no-gpu')throw Object.assign(Error('no adapter'),{unavailable:true})
      device=true
      return ()=>released++
    }},
    './auckland/published.js':{hosted:()=>mode!=='local',prepareSurvey(){}},
    './auckland/packet-reader.js':{},
    './materials.js':{prepareMaterials(){}},
    './main.js':entry.promise,
    './auckland/workers.js':module.promise
  }
  const load=async name=>{
    if(name==='./auckland/workers.js'){
      assert(device)
      assert(calls.includes('./main.js'))
    }
    assert(name in modules,name)
    calls.push(name)
    return modules[name]
  }
  const done=runInNewContext(script,{URLSearchParams,location:{search:''},window,AbortController,
    navigator:{connection:{saveData:mode==='limited'}},CustomEvent,load})
  await tick()
  if(mode==='hide-early')window.dispatchEvent(new Event('pagehide'))
  if(mode==='failed-early'){entry.reject(Error('module'));await done}
  if(mode==='late')new factory.SurveyWorker()
  module.resolve(factory)
  await tick()
  const optOut=['local','limited','no-gpu'].includes(mode)
  const unused=optOut||mode==='failed-early'||mode==='hide-early'
  assert.equal(calls.includes('./auckland/workers.js'),!optOut)
  assert.equal(made.length,unused?0:1,mode)
  if(mode==='hide')window.dispatchEvent(new Event('pagehide'))
  if(mode==='failure')window.dispatchEvent(new Event('walk-load-failure'))
  if(mode==='retry'){
    const event=new Event('error',{cancelable:true})
    made[0].onerror(event)
    assert(event.defaultPrevented)
    assert(made[0].closed)
    assert.equal(new factory.SurveyWorker(),made[1])
  }
  if(mode==='failed')entry.reject(Error('module'))
  else entry.resolve()
  await done
  assert.equal(released,Number(device))
  if(['hide','failed','failure'].includes(mode))assert(made[0].closed)
  if(mode==='ready'){
    assert.equal(new factory.SurveyWorker(),made[0])
    assert.equal(made[0].onerror,null)
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new Event('walk-load-failure'))
    assert(!made[0].closed)
    assert.equal(new factory.SurveyWorker(),made[1])
  }
  for(const worker of made)if(!worker.closed)worker.terminate()
}

const saved=globalThis.Worker
try{
  globalThis.Worker=Worker
  for(const mode of ['ready','late','hide','hide-early','failure','failed','failed-early',
    'retry','local','limited','no-gpu'])await trial(mode)
  made.length=0
  const {prepareMesher}=await import('../src/auckland/workers.js')
  const controller=new AbortController()
  prepareMesher(controller)
  assert.equal(made.length,1)
  rejectAt=1
  assert.throws(()=>startMeshers(2),/worker unavailable/)
  assert(made[0].closed&&controller.signal.aborted)
  rejectAt=-1
  const workers=startMeshers(0)
  assert.equal(workers.length,1)
  assert.equal(workers[0],made[1])
  workers[0].terminate()
}finally{
  if(saved===undefined)delete globalThis.Worker
  else globalThis.Worker=saved
}
console.log('Pages worker handoff, opt-outs, retries and failed startup cleanup passed')
