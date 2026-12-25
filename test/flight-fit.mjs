// Simulate the survey boundary of an isolated roof. The same shape
// shifted in all four quadrants must improve both groups of samples.
import assert from 'node:assert/strict'
import {registration} from '../src/auckland/flight-fit.js'
import {FlightDetail} from '../src/auckland/flight-detail.js'

const site={x:0,z:0,w:512,h:512,id:'a'}
const ring=[[28,29],[95,29],[95,92],[28,92]]
const plan={rings:[ring],ground:10,eave:4}
function photo(dx,dz,strip=false){
  const pixels=new Uint8Array(512*512*4)
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const roof=x>=112+dx&&x<380+dx&&(strip||y>=116+dz&&y<368+dz)
    const i=(512*y+x)*4
    const g=(roof?156:34)+((x*3+5*y)%17)
    pixels[i]=g+9;pixels[i+1]=g;pixels[i+2]=g;pixels[i+3]=255
  }
  return pixels
}
for(const [x,z] of [[12,4],[-6,-10],[6,-6],[-3,11]]){
  const pixels=photo(x,z)
  const result=registration(site,pixels,plan)
  assert(result.accepted)
  assert(Math.abs(result.x-x*.075)<.09&&Math.abs(result.z-z*.075)<.09)
  const same=registration(site,pixels,{...plan,slope:[x*.075/4,z*.075/4,.85]})
  assert(!same.accepted)
}
assert(!registration(site,photo(0,0),plan).accepted)
assert(!registration(site,photo(7,0,true),plan).accepted)
assert(!registration(site,new Uint8Array(512*512*4),plan).accepted)
assert.equal(registration(site,photo(10,0),{...plan,eave:21}),undefined)
assert.equal(registration(site,photo(10,0),{...plan,rings:[ring.slice(0,2)]}),undefined)

const world={houses:()=>[{x:18,z:18,a:6,b:6,c:30,d:30,r:[89,[60,60,300,60,300,300,60,300],874,34,60],s:{x:0,z:0}}]}
function detail(){
  const f=new FlightDetail(2,new URLSearchParams(),()=>{})
  f.active=true;f.target=site;f.world=world
  return f
}
// No eligible buildings means no downloads, even on repeated frames.
{
  const f=detail()
  f.world={houses:()=>[]}
  f.source.load=()=>assert.fail('Queued an empty image')
  f.schedule(performance.now())
  await f.pending.promise
  f.schedule(performance.now()+65000)
  assert.equal(f.stats.runs,1)
  assert.equal(f.stats.misses,0)
}
// Replacing the region while a request is pending aborts the job.
{
  const f=detail()
  let closed=0
  f.source.load=async(a,signal)=>new Promise((resolve,reject)=>{
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
  })
  f.schedule(performance.now())
  await Promise.resolve()
  const {promise,abort}=f.pending
  f.abandon()
  await promise
  assert.equal(f.stats.stale,1)
  assert.equal(f.stats.misses,0)
  assert(abort.signal.aborted)
  assert.equal(f.pending,null)
  f.ready={image:{close(){closed++}}}
  f.abandon()
  assert.equal(closed,1)
}
// A rejected, non-CORS or whole-file response must not create a retry loop.
{
  const f=detail()
  f.source.load=async()=>{throw Error('unavailable')}
  f.schedule(performance.now())
  await f.pending.promise
  assert.equal(f.stats.misses,1)
  for(let i=0;i<=60;i++)f.schedule(performance.now()+i*800)
  assert.equal(f.stats.runs,1)
  assert.equal(f.uniforms.flightArea.value.z,0)
}
// A cancelled photograph has no delay even with a pending network job.
{
  const f=detail()
  f.pending={promise:new Promise(()=>{})}
  const cancel=new AbortController()
  const done=f.forCapture(cancel.signal)
  cancel.abort()
  await assert.rejects(done,{name:'AbortError'})
}
console.log('Roof registration, ambiguous edges, capture cancellation, stale and offline survey handling passed')
