// Serve the on-disk project exactly as browser modules, in a subdirectory.
// URL overrides the local server to verify an actual deployment.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json',
  '.wasm':'application/wasm','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg'}
let failures=0,workerDownloads=0
// PAGES_START=1 exercises the native startup with the local fixture's
// survey and assets. Hold the controls until the texture graph is running.
const pages=!!process.env.PAGES_START&&!process.env.URL
const mapRequests=new Map()
let releaseEntry,overlapped=false
const surfaces=new Promise(done=>releaseEntry=done)
const retryWorker=!!process.env.RETRY_WORKER
const retrySources=!!process.env.RETRY_SOURCES
const sourceFaults=new Map(retrySources?[
  ['station-plans.js',[503,503,503]],['vegetation-parking-strips.js',[503]],
  ['architecture-recovery.js',[429,502]],['rain-coach.js',[504]],
  ['transport.js',[0,503]],['three.module.js',[503]]
]:[])
const restoredSources=new Set()
const interrupts=Number(process.env.RECOVERY)||0
const unloaded=new Set(process.env.RETRY_ASSETS?['/auckland/public/assets/daylight.bin','/auckland/public/assets/road_diff.jpg']:[])
const recovered=new Set()
const serve=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname
  const file=path.split('/').pop()
  const failuresLeft=/^\/auckland\/(?:src|vendor)\//.test(path)&&sourceFaults.get(file)
  if(failuresLeft?.length){
    const status=failuresLeft.shift()
    if(!status){res.destroy();return}
    res.writeHead(status,{'Cache-Control':'no-store'})
    res.end()
    return
  }
  if(failuresLeft)restoredSources.add(file)
  if(retryWorker&&path==='/auckland/src/auckland/build-worker.js'&&workerDownloads++===0){
    res.writeHead(503,{'Cache-Control':'no-store'})
    res.end()
    return
  }
  if(unloaded.delete(path)){
    res.writeHead(503)
    res.end()
    return
  }
  if(process.env.RETRY_ASSETS&&/public\/assets\/(?:daylight\.bin|road_diff\.jpg)$/.test(path))recovered.add(path)
  if(interrupts&&path==='/auckland/src/auckland/rain-sound.js'&&failures++<interrupts){
    res.writeHead(503)
    res.end()
    return
  }
  const name=path==='/auckland/'?'index.html':path.slice('/auckland/'.length)
  try{
    if(!path.startsWith('/auckland/')||!(/^(?:(?:src|public|vendor|Auckland-data)\/[\w/.-]+|index\.html|source-worker\.js)$/.test(name))||name.includes('..'))throw Error()
    let data=await readFile(new URL('../'+name,import.meta.url))
    if(pages&&name==='src/auckland/published.js'){
      const site=data.toString()
        .replace("globalThis.location?.hostname==='bigfarts.github.io'",'true')
        .replace(/const source='[^']+'/, 'const source='+JSON.stringify(base+'Auckland-data/'))
      assert(!site.includes('raw.githubusercontent.com'))
      data=Buffer.from(site)
    }
    if(pages&&name==='src/control.js'){
      let timeout
      overlapped=await Promise.race([surfaces,new Promise(done=>{timeout=setTimeout(()=>done(false),7500)})])
      clearTimeout(timeout)
    }
    if(pages&&/^public\/(assets\/daylight\.bin|assets\/road_diff\.jpg|atlas\/garden\.webp)$/.test(name)){
      mapRequests.set(name,1+(mapRequests.get(name)||0))
      if(mapRequests.size===3)releaseEntry(true)
    }
    res.setHeader('Content-Type',types[extname(name)]||'application/octet-stream')
    res.setHeader('Cache-Control','max-age=60')
    res.end(data)
  }catch{res.writeHead(404);res.end()}
})
if(!process.env.URL)await new Promise(done=>serve.listen(0,'127.0.0.1',done))
const base=process.env.URL||'http://127.0.0.1:'+serve.address().port+'/auckland/'
const errors=[]
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({serviceWorkers:interrupts?'block':'allow',viewport:{width:1320,height:850},reducedMotion:'reduce'})
  page.setDefaultTimeout(100000)
  page.on('pageerror',e=>{console.log('JS',e.message.slice(0,410));errors.push(e.message.slice(0,210))})
  page.on('console',m=>{
    if((interrupts&&failures<=interrupts||retryWorker||process.env.RETRY_ASSETS)&&m.text().includes('503'))return
    if(m.type()==='error'&&errors.length<6){console.log('GL',m.text().slice(-510));errors.push(m.text().slice(-260))}
    else if(m.type()==='warning'&&/unavailable|failed|Failed/.test(m.text()))console.log(m.text().slice(0,142))
  })
  let n=0,data=0
  page.on('response',r=>{
    n++
    if(r.url().includes('/Auckland-data/'))data++
    if(r.status()>=400&&errors.length<6)console.log(r.status(),r.url().slice(0,140))
  })
  // Observe the same text and progress indicator a visitor sees.
  await page.addInitScript(()=>{
    performance.setResourceTimingBufferSize(12000)
    const frames=window.loadFrames=[]
    const observer=new MutationObserver(()=>{
      const value=document.getElementById('percentage')
      if(!value){
        if(frames.length)observer.disconnect()
        return
      }
      const starting=document.querySelector('#track[data-starting]')!==null
      if(frames.at(-1)?.[0]!==value.textContent)
        frames.push([value.textContent,starting])
    })
    observer.observe(document,{subtree:true,childList:true,characterData:true})
  })
  const begin=Date.now()
  await page.goto(base+'?debug&q=1&traffic=still',{waitUntil:'domcontentloaded'})
  console.log('Modules',n,Date.now()-begin)
  const ready=async()=>{
    await page.waitForFunction(()=>!document.getElementById('loading')||document.getElementById('reload')?.hidden===false)
    return page.evaluate(()=>document.querySelector('#status')?.textContent)
  }
  let status=await ready()
  if(interrupts===2){
    assert.match(status,/could not finish loading/)
    assert.equal(failures,2)
    await Promise.all([page.waitForEvent('domcontentloaded'),page.click('#reload')])
    status=await ready()
  }
  assert.ok(await page.evaluate(()=>!!window.pilot&&!document.querySelector('#loading')),status||'Missing pilot')
  await page.waitForFunction(()=>view.info.sample>=view.samples)
  console.log('First view',Date.now()-begin,'ms',n,'requests',data,'sheets',await page.locator('#street').textContent())
  if(pages){
    assert(overlapped,'Surface requests must start before the last native module')
    const counts=await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>/\/(?:daylight\.bin|road_diff\.jpg|garden\.webp)$/.test(r.name)&&r.responseStatus===200).length)
    assert.equal(counts,3)
    assert.deepEqual([...mapRequests.values()],[1,1,1])
    console.log('Sky, street and foliage loaded once while the controls were still pending')
  }
  const frames=await page.evaluate(()=>window.loadFrames)
  assert.deepEqual(frames.shift(),['',true])
  assert.ok(frames.length>=3)
  let last=0
  for(const [message,pending] of frames){
    const percent=parseInt(message,10)
    assert(!pending&&percent>last&&percent<=100,'Unexpected loading progress '+[pending,percent,last])
    last=percent
  }
  assert(last>=90)
  if(process.env.OUT)await page.screenshot({path:process.env.OUT+'Arrival.jpg',quality:95})
  if(interrupts)assert.equal(failures,interrupts+1)
  if(retrySources){
    assert.equal(restoredSources.size,sourceFaults.size)
    const state=await page.evaluate(async()=>[
      performance.getEntriesByType('navigation')[0]?.type,
      navigator.serviceWorker.controller?.scriptURL,await caches.keys(),
      sessionStorage.getItem('auckland.walk.lastRetry')])
    console.log('Retried modules',Array.from(restoredSources),state)
    assert.deepEqual(state,['navigate',base+'source-worker.js',[],null])
  }
  if(retryWorker){
    assert(workerDownloads>=2)
    assert.equal(await page.evaluate(()=>performance.getEntriesByType('navigation')[0]?.type),'navigate')
    const state=await page.evaluate(()=>[region.workers.length,region.stats.jobs,!!region.failure,region.pending.size])
    assert.equal(state[0],2)
    assert(state[1]>0&&!state[2]&&!state[3])
  }
  if(process.env.RETRY_ASSETS){
    assert.equal(unloaded.size,0)
    assert.equal(recovered.size,2)
    assert.equal(await page.evaluate(()=>performance.getEntriesByType('navigation')[0]?.type),'navigate')
  }
  assert.equal(await page.locator('#openMini').isVisible(),true)
  assert.equal(await page.locator('#find').isVisible(),false)
  await page.keyboard.press('n')
  await page.locator('#find').click()
  await page.waitForSelector('#atlas[open]')
  await page.keyboard.press('Escape')
  await page.keyboard.press('n')
  await page.click('#help')
  for(const id of ['Keys','Options','Places']){
    await page.click('#tab'+id)
    await page.waitForSelector('#guide'+id+':visible')
    if(process.env.OUT)await page.screenshot({path:process.env.OUT+id+'.jpg',quality:92})
  }
  await page.click('[data-place="3"]')
  await page.waitForFunction(()=>document.getElementById('street').textContent==='New Lynn Station'&&view.info.sample>=view.samples)
  if(process.env.OUT)await page.screenshot({path:process.env.OUT+'Train.jpg',quality:95})
  const details=await page.evaluate(()=>[view.info.triangles,view.info.calls,view.gpu.stats.active?view.gpu.stats.errors.length+view.gpu.stats.missed:-1])
  console.log('New Lynn',Date.now()-begin,'ms',n,'requests',data,'sheets',details)
  assert.ok(details[0]>100000&&details[2]===0)
  if(process.env.GROUND){
    const {groundChecks}=await import('./surface-render.mjs')
    await groundChecks(page)
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  serve.close()
}
