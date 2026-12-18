// A repeatable cold visit and motion trace on the local viewer.
// Monitor the actual draws so a missed frame counts against the average.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const root=process.env.URL||'http://127.0.0.1:5196/'
const url=new URL(root)
url.searchParams.set('debug','')
for(const [k,v] of Object.entries({q:'1',here:'-174.77,2992.41,2.866,0',wind:'0',date:'2027-01-20',hour:'13:18'})){
  if(!url.searchParams.has(k))url.searchParams.set(k,v)
}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))})
  page.setDefaultTimeout(90000)
  await page.addInitScript(()=>performance.setResourceTimingBufferSize(16000))
  await page.goto(url.href,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.pilot||document.getElementById('reload')?.hidden===false)
  const startup=await page.evaluate(()=>{
    if(!window.pilot)throw Error(document.getElementById('loading').textContent)
    const marks=Object.fromEntries(performance.getEntriesByType('mark').map(m=>[m.name,Math.round(m.startTime)]))
    const scripts=performance.getEntriesByType('resource').filter(r=>!r.name.includes('/Auckland-data/')&&/\.js($|\?)/.test(r.name))
    return {street:document.getElementById('street').textContent,marks,scripts:scripts.length}
  })
  console.log('Cold start in ms',startup)
  assert.ok(startup.marks['walk/first']>0)
  const settle=()=>page.waitForFunction(()=>view.info.sample>=view.samples)
  await settle()
  const [width,yaw,pitch]=await page.evaluate(()=>{
    const draw=view.draw
    window.trace=[]
    view.draw=function(...args){
      const t=performance.now()
      const result=draw.apply(this,args)
      const {x,z}=view.camera.position
      trace.push({t,x,z,w:Math.round(1/view.uniforms.pixel.value.x),phase:window.phase})
      return result
    }
    return [view.renderer.domElement.width,view.camera.rotation.y,view.camera.rotation.x]
  })
  const phase=name=>page.evaluate(name=>window.phase=name,name)
  await phase('turn')
  for(const key of ['ArrowLeft','ArrowRight']){
    await page.keyboard.down(key)
    await page.waitForTimeout(1144)
    await page.keyboard.up(key)
  }
  // A slow turn can leave the camera several degrees off course. Aim
  // down the same street across machines before comparing movement.
  await page.evaluate(([a,h])=>{pilot.advance(0,0,a,h)},[yaw,pitch])
  await phase('walk')
  await page.keyboard.down('w')
  await page.waitForTimeout(2600)
  await phase('sprint')
  await page.keyboard.down('Shift')
  await page.waitForTimeout(4290)
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  await phase('stop')
  await settle()
  await page.waitForFunction(()=>!region.loading&&!region.queue.length&&!region.pending.size&&!region.ready.length&&
    !region.light.active&&!region.light.next&&!region.shadowPending&&view.info.sample>=view.samples)
  const data=await page.evaluate(()=>{
    const p=view.camera.position,[x,z]=region.toRegion(p.x,p.z)
    const centre=region.light.centre
    return {frames:trace,gl:view.renderer.getContext().getError(),
      shadow:!!view.overview.worldSun.value,rapid:region.rapidPatch,
      offset:centre?Math.max(Math.abs(x-centre.x),Math.abs(z-centre.z)):null}
  })
  assert.equal(data.gl,0)
  assert.ok(data.shadow,'The district shadow must be ready on stopping')
  assert.ok(!data.rapid,'The fast travel paint must be replaced on stopping')
  if(data.offset!==null)assert.ok(data.offset<=8.21,'The light grid must still cover the eye')
  assert.deepEqual(errors,[])
  assert.equal(data.frames.at(-1).w,width,'Stopped view must recover full detail')
  const report=[]
  for(const name of ['turn','walk','sprint']){
    const frames=data.frames.filter(f=>f.phase===name)
    assert.ok(frames.length>3,name)
    const first=frames[0],last=frames.at(-1)
    const gaps=frames.slice(1).map((f,i)=>f.t-frames[i].t).sort((a,b)=>a-b)
    const distance=Math.hypot(last.x-first.x,last.z-first.z)
    report.push({name,fps:Math.round(gaps.length*1000/(last.t-first.t)),
      p95ms:+gaps[Math.floor(.95*(gaps.length-1))].toFixed(1),
      over50ms:gaps.filter(t=>t>50).length,metres:+distance.toFixed(1),
      renderWidth:Math.min(...frames.map(f=>f.w)),idleWidth:width})
  }
  console.table(report)
  assert.ok(report[1].metres>0&&report[2].metres>report[1].metres)
  assert.ok(report[1].renderWidth<width)
}finally{await browser.close()}
