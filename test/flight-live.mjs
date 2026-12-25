// Optional live test. Run with a local dev server or an explicit URL.
// This makes byte-range requests to the public NZ Imagery collection.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

const root=process.env.URL||'http://127.0.0.1:5196/'
const browser=await chromium.launch({headless:true,channel:'chrome',
  args:['--enable-gpu','--ignore-gpu-blocklist','--disable-webgl']})
const eye=[18287,33696.38,-.6516,-.845,84.04,51]
const path='https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/'
const page=await browser.newPage({viewport:{width:1162,height:728},reducedMotion:'reduce'})
const errors=[],responses=[]
page.setDefaultTimeout(130000)
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(r.url().startsWith(path))responses.push([r.status(),r.request().headers()])})
const state=()=>page.evaluate(()=>{
  const f=region.horizon.ortho.flight
  return {active:f.active,id:f.current,aim:f.target?.id,...f.stats,
    cache:f.source.images.size,plan:f.uniforms.flightPlan.value?.image?.width,
    sample:view.info.sample,missed:view.gpu.stats.missed,errors:view.gpu.stats.errors}
})
const ready=async()=>{
  await page.waitForFunction(()=>{
    const f=region.horizon.ortho.flight
    return f.current&&f.target?.id===f.current&&view.info.sample>=view.samples
  },null,{timeout:26000})
  const s=await state()
  assert.equal(s.missed,0)
  assert.deepEqual(s.errors,[])
  return s
}
async function start(q,options=''){
  const url=new URL(root)
  url.search='?debug&q='+q+'&wind=0&traffic=still&trains=still&here='+eye.join(',')+options
  await page.goto(url.href,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.pilot||document.querySelector('#reload')?.hidden===false)
  assert(await page.evaluate(()=>!!window.pilot))
}
try{
  await start(1,'&native=0')
  await page.waitForTimeout(1180)
  assert.equal((await state()).active,false)
  assert.equal(responses.length,0)
  await start(1)
  const initial=await ready()
  assert.equal(initial.blocks,4)
  assert(initial.plan>0&&initial.plans>0)
  assert(initial.bytes<4*1024*1024)
  assert.equal(initial.misses,0)
  assert.equal(initial.displayed,1)
  assert(responses.length>0)
  for(const [status,headers] of responses){
    assert.equal(status,206)
    assert(!headers.cookie&&!headers.referer)
    assert.match(headers.range,/^bytes=\d+-\d+$/)
  }

  // Adjacent station, then return to the exact first camera.
  await page.evaluate(p=>pilot.visit({pose:p}),[eye[0]+38.4,...eye.slice(1)])
  const second=await ready()
  assert.notEqual(second.id,initial.id)
  assert(second.hits>=2&&second.blocks<=6)
  await page.evaluate(p=>pilot.visit({pose:p}),eye)
  const third=await ready()
  assert.equal(third.id,initial.id)
  assert.equal(third.requests,second.requests)
  assert.equal(third.cache,second.cache)
  assert.equal(third.displayed,3)
  console.log('Four-block visit, adjacent reuse, round trip',{first:initial.bytes,second:second.bytes-initial.bytes,hits:third.hits})

  // A server returning HTTP 200 to a Range request is an error even
  // when the body could be decoded. Keep the regular survey functional.
  let refused=0
  await page.route(path+'**',r=>{
    refused++
    return r.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},body:'range ignored'})
  })
  await page.evaluate(p=>pilot.visit({pose:p}),[-226.285,675.107,-.6516,-.8492,85.386,51])
  await page.waitForFunction(()=>region.horizon.ortho.flight.stats.misses>0,null,{timeout:16000})
  assert(refused>=1)
  const n=refused
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(660)
  await page.keyboard.up('KeyW')
  await page.waitForTimeout(2240)
  await page.waitForFunction(()=>view.info.sample>=view.samples)
  const last=await state()
  assert.equal(last.misses,1)
  assert.equal(last.displayed,3)
  assert.equal(last.missed,0)
  assert.equal(refused,n)
  assert.deepEqual(last.errors,[])
  assert.deepEqual(errors,[])
  console.log('Full-file response rejected, renderer continued walking')
}finally{
  await browser.close()
}
