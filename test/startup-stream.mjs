// Run the real priority, worker retry, group assembly and spatial-index
// paths with tiny CPU-only packets. No worker threads or renderer needed.
import assert from 'node:assert/strict'
import {Stream} from '../src/auckland/stream.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {landCoverage} from '../src/auckland/ridge-mesh.js'

class Worker {
  jobs=[]
  postMessage(job){
    if(job.task==='bridges'){this.setup=true;return}
    assert.ok(this.setup)
    this.jobs.push(job)
  }
  terminate(){this.stopped=true}
}
function snapshot(quality,x,z,initial,retry){
  const s=Object.create(Stream.prototype),noop=()=>{}
  const jobs=[],delivered=new Set(),cover=landCoverage()
  let updates=0,depth=0
  Object.assign(s,{
    quality,id:0,flyHeight:0,travel:0,aheadX:0,aheadZ:0,archive:{tiles:new Map(),retain:noop},
    view:{region:initial?null:s,scene:{add:noop},dryCrossings:noop},stats:{compile:0,jobs:0,meshing:0},
    queue:[],ready:[],groups:new Map(),pending:new Map(),gardenSteps:new GardenSteps(),obstacles:new Map(),
    world:{at:()=>true,terrain:()=>45,bridges:{at:noop}},
    horizon:{ridge:[435,734,984][quality],seek:async()=>{},outlook:{coverage(){updates++}},
      mat:{inner:{ground:{uniforms:{groundCoverage:{value:cover}}}}}},
    traffic:{plan:noop},marina:{seek:noop},skyline:noop,trains:{prime:noop},harbour:noop,paint:noop
  })
  s.workers=Array.from({length:quality?2:1},(_,i)=>s.startWorker(i,new Worker()))
  assert.deepEqual(s.channels,s.workers)
  s.plan(x,z)
  assert.equal(s.workers[0].jobs[0].task,'detail')
  if(retry){
    const failed=s.workers[0],job=failed.jobs[0]
    assert.equal(failed.jobs.length,1)
    failed.onerror({preventDefault:noop})
    assert.equal(failed.stopped,true)
    assert.equal(s.channels[0],s.workers[0])
    assert.deepEqual(s.workers[0].jobs,[job])
  }
  // Alternate fast and slow workers. Each worker preserves its own FIFO.
  for(let count=0;s.queue.length||s.pending.size||s.ready.length;count++){
    assert.ok(count<320)
    const preferred=s.workers[count%3?0:1]
    const worker=preferred?.jobs.length?preferred:s.workers.find(w=>w.jobs.length)
    assert.ok(worker)
    depth=Math.max(depth,worker.jobs.length)
    const item=worker.jobs.shift()
    assert.equal(worker.job.id,item.id)
    assert.ok(!delivered.has(item.id))
    delivered.add(item.id)
    const {id,x,z,level,key,task}=item
    const block=task==='block'
    worker.onmessage({data:{id,obj:{
      x,z,level,parts:[],labels:[],trees:[],ms:1,solids:block?[[x+8,z+5,1,.3,.215]]:[],
      gardenSteps:block?[{x:x+5,z:z+7,tx:1,tz:0,half:.58,steps:[1,46]}]:null,cars:block?[key]:[]
    }}})
    s.apply(1000,initial)
    if(initial&&s.pending.size)assert.equal(updates,0)
    if(!initial)s.worldChanged=false
    jobs.push(key)
  }
  assert.equal(depth,initial?2:1)
  if(initial)assert.equal(updates,1)
  assert.equal(jobs.length,s.wanted.size+1)
  assert.equal(s.groups.size,s.wanted.size)
  assert.equal(s.stats.jobs,jobs.length)
  assert.equal(s.patch,s.patchKey)
  assert.ok(s.obstacles.size>0&&s.gardenSteps.cells.size>0)
  for(const item of s.wanted.values()){
    assert.equal(s.groups.get(item.key).level,item.level)
    if(item.task==='block')assert.equal(s.gardenSteps.at(item.x+5.5,item.z+7),46)
  }
  return {
    jobs:jobs.sort(),cars:s.traffic.parked.flat().sort(),
    steps:s.gardenSteps.cells,obstacles:s.obstacles
  }
}
const prior=globalThis.Worker
globalThis.Worker=Worker
try{
  for(const [q,x,z] of [[0,-231.21,-54.9],[1,-174.77,2992.41],[2,2690.38,16470.16]]){
    const reference=snapshot(q,x,z,false,false)
    assert.deepEqual(snapshot(q,x,z,true,false),reference)
    assert.deepEqual(snapshot(q,x,z,true,true),reference)
    console.log({quality:q,jobs:reference.jobs.length,parked:reference.cars.length,obstacleCells:reference.obstacles.size})
  }
}finally{
  if(prior===undefined)delete globalThis.Worker
  else globalThis.Worker=prior
}
