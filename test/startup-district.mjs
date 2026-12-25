// The opening survey can finish before or after the textures. The
// selected jobs, sheet order and worker retry must agree in both cases.
import assert from 'node:assert/strict'
import {startDistrict} from '../src/auckland/walk.js'
import {reliefRadius} from '../src/auckland/horizon.js'

const tick=()=>new Promise(done=>setImmediate(done))
const noop=()=>{}
class Worker {
  jobs=[]
  sheets=[]
  postMessage(item,transfer){
    if(item.task==='bridges'){this.roads=true;return}
    assert.ok(this.roads)
    if(item.task==='insert'){
      const {raw,roofData,gradeData,parcels,pasture}=structuredClone(item,{transfer})
      assert.ok(raw.byteLength&&roofData&&gradeData&&pasture&&parcels)
      this.sheets.push(raw[0])
    }else{
      assert.deepEqual(this.sheets,[1,2])
      this.jobs.push(item)
    }
  }
  terminate(){this.dead=true}
}
const makeSheet=id=>({heights:new Uint8Array([id,0]),roofData:new Uint8Array(8),
  gradeData:new Int16Array(16),parcels:new Uint8Array(4),pasture:new Uint8Array(4)})
async function trial(q,x,z,mode,extra=''){
  const opts=new URLSearchParams('here='+[x,z,.2,0]+extra)
  const workers=Array.from({length:q?2:1},()=>new Worker())
  const controller=new AbortController()
  const archive={tiles:new Map([['-1_-1',makeSheet(1)]]),listeners:new Set(),retain:noop}
  let resume
  archive.opening=new Promise(done=>{resume=done})
  const s=startDistrict(archive,q,opts,workers,controller.signal)
  await tick()
  assert.ok(!s.pending.size)
  if(mode==='abort'){
    controller.abort()
    resume(true)
    await tick()
    assert.equal(archive.listeners.size,0)
    assert.ok(!s.pending.size)
    return
  }
  const next=makeSheet(2)
  archive.tiles.set('0_0',next)
  for(const receive of archive.listeners)receive(next)
  const seen=[]
  function reply(){
    const worker=workers.find(w=>w.jobs.length)
    if(!worker)return false
    const item=worker.jobs.shift()
    assert.equal(worker.job,item)
    seen.push(item)
    worker.onmessage({data:{id:item.id,obj:{ms:1}}})
    return true
  }
  const view={dryCrossings:noop}
  if(mode==='late')s.view=view
  resume(mode!=='failed')
  await tick()
  if(mode==='retry'){
    const old=workers[0]
    old.onerror({preventDefault:noop})
    assert.ok(old.dead)
    assert.equal(s.channels[0],workers[0])
    assert.equal(workers[0].jobs[0],old.job)
  }
  if(mode==='warm'||mode==='retry'){
    while(reply()){}
    assert.equal(seen.length,3*workers.length)
    assert.equal(seen.length,s.ready.length)
  }else if(mode==='running'){
    assert.ok(workers[0].job)
  }else assert.equal(s.pending.size,0)
  Object.assign(s,{view,skyline:noop,harbour:noop,traffic:{plan:noop},trains:{prime:noop},
    horizon:{ridge:reliefRadius(q,opts),seek:async()=>{}},marina:{seek:noop}})
  s.world.terrain=()=>40
  s.world.bridges={at:noop}
  s.plan(x,z)
  while(reply()){}
  assert.ok(!s.queue.length)
  assert.equal(s.ready.length,s.wanted.size+1)
  assert.equal(s.ready.length,s.pending.size)
  assert.equal(new Set(seen.map(j=>j.key)).size,seen.length)
  assert.equal(s.stats.jobs,seen.length)
  assert.equal(seen[0].task,'detail')
  for(const worker of workers)assert.deepEqual(worker.sheets,[1,2])
  return seen.sort((a,b)=>a.id-b.id)
}

assert.equal(startDistrict(null,1,new URLSearchParams(),[],new AbortController().signal),null)
const aborted=new AbortController()
aborted.abort()
assert.equal(startDistrict({},1,new URLSearchParams(),[],aborted.signal),null)
const old=globalThis.Worker
globalThis.Worker=Worker
try{
  for(const [q,x,z,extra=''] of [[0,-458,-3346],[1,-174.77,2992.41],[2,-231.21,-54.9],[2,0,0,'&reliefDistance=0']]){
    const ref=await trial(q,x,z,'late',extra)
    for(const mode of ['warm','running','retry','failed'])assert.deepEqual(await trial(q,x,z,mode,extra),ref)
    assert.deepEqual(await trial(q,x,z,'snap',extra+'&snap=address'),ref)
    await trial(q,x,z,'abort',extra)
  }
}finally{
  if(old===undefined)delete globalThis.Worker
  else globalThis.Worker=old
}
console.log('Opening queue, delayed coverage, snap, cancellation and mesher retry passed')
