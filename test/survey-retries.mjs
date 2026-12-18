// Exercise public survey recovery and bounded retries without a server.
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {revision} from '../src/webgpu/revision.js'

const library=readFileSync(new URL('../public/assets/webgpu/programs.bin',import.meta.url))
assert.equal(revision,createHash('sha256').update(library).digest('hex').slice(0,16))
globalThis.location={hostname:'bigfarts.github.io',pathname:'/auckland/'}
const {payload}=await import('../src/auckland/archive.js?stalled')
const body='globalThis.loadAuckland("5_10","'+gzipSync('land and levels').toString('base64')+'");'
const nativeTimer=setTimeout,nativeClear=clearTimeout
const timers=new Set()
function expire(){
  const [t]=timers
  assert.equal(timers.size,1)
  timers.delete(t)
  t.fn()
  return t.ms
}
let attempts=0
function stuck(signal){
  const p=new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)))
  const wait=expire()
  assert(wait<=28000)
  return p
}
try{
  globalThis.setTimeout=(fn,ms)=>{
    if(ms<2000){queueMicrotask(fn);return}
    const timer={fn,ms}
    timers.add(timer)
    return timer
  }
  globalThis.clearTimeout=timer=>timers.delete(timer)
  const failures=[]
  globalThis.fetch=async(url,options)=>{
    assert(url.endsWith('/sheets/5_10.js'))
    assert.equal(options.credentials,'omit')
    assert.equal(options.cache,attempts?'reload':'default')
    attempts++
    failures.push([...timers][0].ms)
    const {signal}=options
    if(attempts===1)return stuck(signal)
    if(attempts===2)return {ok:true,body:{getReader:()=>({
      read:()=>stuck(signal),releaseLock(){}
    })}}
    const enc=new TextEncoder()
    let i=0,last
    return {ok:true,body:{getReader:()=>({
      async read(){
        const [timer]=timers
        assert(timer&&timer!==last)
        last=timer
        if(i>=body.length)return {done:true}
        i+=7
        return {value:enc.encode(body.slice(i-7,i))}
      },releaseLock(){}
    })}}
  }
  const blobs=await Promise.all([payload('sheets/5_10'),payload('sheets/5_10')])
  assert.deepEqual(failures,[7950,14500,28000])
  assert.equal(attempts,3)
  assert.notEqual(blobs[0].buffer,blobs[1].buffer)
  for(const b of blobs)assert.equal(new TextDecoder().decode(b),'land and levels')
  assert.equal(timers.size,0)
  attempts=0
  globalThis.fetch=async()=>{attempts++;return new Response('unrecognised payload')}
  await assert.rejects(payload('sheets/5_10'),/Invalid Auckland data/)
  assert.equal(attempts,3)
  attempts=0
  await assert.rejects(payload('footways/5_10'),/Invalid Auckland data/)
  assert.equal(attempts,1)
  assert.equal(timers.size,0)
}finally{
  globalThis.setTimeout=nativeTimer
  globalThis.clearTimeout=nativeClear
}
console.log('Cold headers, stalled bodies, shared requests, recovery, corrupt packets and program revision passed')
