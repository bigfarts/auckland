import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {campusPlaces} from '../src/auckland/campus-places.js'
import {toRegion} from '../src/auckland/archive.js'

const out=process.env.OUT
if(out)await mkdir(out,{recursive:true})
const touch=process.argv.includes('--touch')
const url=new URL(process.env.URL||'http://127.0.0.1:5196/')
url.search='?debug&at=0&q='+(process.env.QUALITY||0)+'&hour=15:46&date=2026-12-18&traffic=still&weather=clear'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1356,height:874},
    isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(/GL_INVALID|VALIDATE_STATUS|Shader Error|Missing .+aterial/i.test(e.text()))errors.push(e.text().slice(0,320))})
  const capture=async name=>{
    if(out)await page.screenshot({path:join(out,name+'.jpg'),quality:96})
  }
  page.setDefaultTimeout(100000)
  await page.goto(url.href)
  await page.waitForSelector('#loading',{state:'detached'})
  const map=page.locator('#aucklandMap'),field=page.locator('#address')
  const open=async()=>{
    await page.locator('#openMini').click()
    await page.locator('#results button').first().waitFor()
  }
  async function search(term,p){
    await field.fill(term)
    await page.waitForFunction(n=>document.getElementById('mapChoice').textContent===n,p.name,{timeout:6600})
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
    const name=await page.locator('#results b').first().textContent()
    assert.equal(name,p.name,term)
  }
  await open()
  const main=campusPlaces[0]
  for(const query of ['UoA','Old Arts','105','Clock Tower','University of Auckland'])await search(query,main)
  await page.waitForTimeout(243)
  await capture('campus-map')
  // The walk button reserves the lower centre of the phone chart.
  // Tap the exposed symbol north of it. A desktop fits both buildings.
  const target=campusPlaces.find(p=>p.building===(touch?'102':'109'))
  const position=await map.evaluate((m,[x,z])=>({x:m.clientWidth*.5+x,y:m.clientHeight*.5+z}),
    [(target.x-main.x)*main.zoom,(target.z-main.z)*main.zoom])
  if(touch)await map.tap({position})
  else await map.click({position})
  await page.waitForFunction(n=>document.getElementById('mapChoice').textContent===n,target.name,{timeout:4900})
  for(const [i,p] of campusPlaces.entries()){
    if(i)await open()
    const q=p.building?'UoA '+p.building:p.name
    await search(q,p)
    await page.locator('#walkHere').click()
    await page.waitForSelector('#atlas',{state:'hidden'})
    await page.waitForFunction(()=>view.info.sample>=view.samples)
    const state=await page.evaluate(()=>{
      const {x,y,z}=view.camera.position,h=region.floor(x,z)
      return {x,z,y,blocked:region.blocked(x,z,h),gpuErrors:view.gpu.stats.active?view.gpu.stats.errors.length+view.gpu.stats.missed:-1,label:region.label(x,z)}
    })
    const [x,z]=toRegion(state.x,state.z)
    console.log(i,p.name,[+x.toFixed(2),+z.toFixed(2)],state.label,state.blocked?'blocked':'clear')
    await capture('campus-'+i)
    assert(Math.hypot(x-p.x,z-p.z)<.01,'arrival at '+p.name)
    assert(!state.blocked,'obstructed arrival at '+p.name)
    assert.equal(state.gpuErrors,0,p.name)
    assert.deepEqual(errors,[])
  }
  console.log(campusPlaces.length,'City Campus and Wellesley destinations verified')
}finally{
  await browser.close()
}
