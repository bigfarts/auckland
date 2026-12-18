import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {latLon,fromLatLon,coordinateQuery} from '../src/auckland/coordinates.js'

for(const [x,z,lat,lon] of [
  [-186.37,2992.6,-36.88365021858949,174.74844869262978],
  [77911,-72818,-36.1848019288897,175.60114077718282],
  [-28251,-49741,-36.41262336460043,174.42483926568204]
]){
  const [u,v]=fromLatLon(lat,lon),[a,b]=latLon(x,z)
  assert.ok(Math.hypot(u-x,v-z)<.003)
  assert.ok(Math.hypot(a-lat,b-lon)<.0000001)
}
assert.ok(coordinateQuery('-36.883650 174.748449').x<0)
assert.equal(coordinateQuery('10 Picton Street'),null)
assert.equal(coordinateQuery('36.8° S, 174.75° E').lat,-36.8)

const host=process.env.URL||pathToFileURL(resolve('Auckland.html')).href
const options=process.env.OPTS||''
const id=process.env.TRIAL||'map-check'
const errors=[]
await mkdir('screens',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--enable-webgl']})
try{
  const compact=!!process.env.PHONE
  const page=await browser.newPage({reducedMotion:'reduce',viewport:compact?{width:390,height:844}:{width:1500,height:1000},
    hasTouch:compact,isMobile:compact,deviceScaleFactor:compact?2:1})
  page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,660));if(m.type()==='error')errors.push(m.text().slice(0,300))})
  page.on('pageerror',e=>errors.push(e.message))
  const wait=async()=>page.waitForFunction(()=>window.view&&view.info.sample>=view.samples,null,{timeout:120000})
  const snap=async label=>page.screenshot({path:'screens/'+id+label+'.jpg',quality:95})
  await page.goto(host+'?debug&q='+(compact?0:1)+options)
  await wait()
  await page.waitForFunction(()=>document.getElementById('minimap').dataset.roads)
  await snap('start')
  const status=async()=>page.evaluate(()=>[document.getElementById('street').textContent,document.getElementById('locality').textContent,
    document.getElementById('heading').textContent,document.getElementById('minimap').dataset.roads,view.info.bounces,view.info.sample])
  const start=await status()
  console.log(start)
  assert.equal(start[0],'Picton Street')
  assert.equal(start[1],'Freemans Bay')
  assert.ok(start[3].includes('Picton Street'))
  assert.equal(start[4].enabled,true)
  const key=k=>page.keyboard.press(k)
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(420)
  await page.keyboard.up('ArrowRight')
  assert.notEqual((await status())[2],start[2])
  await page.keyboard.down('w')
  await page.waitForTimeout(320)
  await page.keyboard.up('w')
  assert.equal(await page.locator('#hud').evaluate(el=>getComputedStyle(el).opacity),'1')
  assert.ok(await page.locator('#hud.away #miniFrame').isVisible())
  await snap('walking')
  await key('i')
  assert.equal(await page.locator('#hud').evaluate(el=>getComputedStyle(el).opacity),'0')
  await key('i')
  await key('n')
  assert.ok(await page.locator('#miniFrame').isHidden())
  assert.ok(await page.locator('#find').isVisible())
  await key('n')
  assert.ok(await page.locator('#find').isHidden())
  await page.locator('#openMini').click()
  await page.waitForFunction(()=>document.getElementById('aucklandMap').dataset.roads?.includes('Picton Street'))
  await snap('nearby')
  await page.locator('#extent').click()
  await page.waitForTimeout(220)
  await snap('city')
  await page.locator('#locate').click()
  await page.waitForFunction(()=>document.getElementById('aucklandMap').dataset.roads?.includes('Picton Street'))
  await page.locator('#shutMap').click()
  await key('g')
  await page.waitForTimeout(180)
  await snap('area')
  await page.fill('#address','-36.883650, 174.748449')
  await page.waitForFunction(()=>document.querySelector('#results button b')?.textContent==='Dominion Road')
  await page.waitForTimeout(460)
  await snap('search')
  await page.locator('#walkHere').click()
  await page.waitForFunction(()=>!document.querySelector('#atlas').open)
  await wait()
  await snap('arrival')
  const end=await status()
  console.log(end)
  assert.deepEqual(end.slice(0,2),['Dominion Road','Mount Eden'])
  assert.ok(end[3].includes('Dominion Road'))
  if(compact){
    for(const [width,height] of [[320,568],[844,390],[590,356]]){
      await page.setViewportSize({width,height})
      await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h&&Math.abs(view.camera.aspect-w/h)<.004,[width,height])
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
      await wait()
      await snap('compact'+width)
      await key('g')
      await page.waitForTimeout(270)
      await snap('lookup'+width)
      await page.locator('#shutMap').click()
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
