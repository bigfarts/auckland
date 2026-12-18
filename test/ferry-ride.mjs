// Exercise the same B action and touch button from pier to pier.
// URL can be Vite, the static site or a file:/// path to Auckland.html.
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'

const url=new URL(process.env.URL||'http://127.0.0.1:5196/')
const touch=process.argv.includes('--touch')
url.search='?at=7&debug&q='+(process.env.QUALITY||'0')+
  '&date=2027-02-15&hour=13:28&traffic=still&weather=clear'
const out=process.env.OUT
if(out)await mkdir(out,{recursive:true})
const errors=[]
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({reducedMotion:'reduce',hasTouch:touch,isMobile:touch,
    viewport:touch?{width:390,height:844}:{width:1240,height:796}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(/Shader Error|VALIDATE_STATUS|shader failed|ferry schedule unavailable/i.test(e.text()))errors.push(e.text())})
  page.setDefaultTimeout(90000)
  const button=page.locator('#ride')
  const press=()=>touch?button.tap():page.keyboard.press('b')
  async function stage(name,text){
    await page.waitForFunction(t=>{
      const el=document.querySelector('#ride')
      return el&&!el.hidden&&el.textContent.includes(t)
    },text)
    const state=await page.evaluate(()=>{
      const p=view.camera.position,[x,z,yaw]=region.toRegion(p.x,p.z,view.camera.rotation.y)
      const sim=region.marina.ferries,c=sim.context(x,z)
      const y=region.floor(p.x,p.z)
      const r=document.getElementById('ride').getBoundingClientRect()
      return {x,z,yaw,aboard:c?.aboard,route:c?.route,seconds:sim.second,blocked:region.blocked(p.x,p.z,y),
        offset:p.y-y,gpuErrors:view.gpu.stats.active?view.gpu.stats.errors.length+view.gpu.stats.missed:-1,
        fits:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}
    })
    console.log(name,Math.round(state.seconds),state.route,state.x.toFixed(2),state.z.toFixed(2))
    assert.equal(state.gpuErrors,0,name+' WebGPU error')
    assert.ok(state.fits,name+' prompt must fit')
    assert.equal(state.blocked,false,name+' clear standing room')
    assert.ok(Math.abs(state.offset-1.67)<.08,name+' eye height follows the deck')
    if(out)await page.screenshot({path:join(out,name+'.jpg'),quality:94})
    return state
  }
  await page.goto(url.href)
  await page.waitForSelector('#loading',{state:'detached'})
  const pier=await stage('pier','Board 13:40 to Devonport')
  assert.equal(await button.count(),1,'only one ride control')
  assert.equal(pier.aboard,false)
  assert.equal(pier.route,'DEV')
  await press()
  const aboard=await stage('board','Get off at Downtown')
  assert.ok(aboard.aboard)
  assert.ok(aboard.seconds>=49193&&aboard.seconds<=49200)
  const departing=await stage('departure','Skip to Devonport')
  assert.equal(departing.aboard,true)
  // Move time forward on the same voyage. Check the actual renderer,
  // collision hull and pilot agree after a turn and a large displacement.
  await page.evaluate(()=>view.climate.set({date:'2027-02-15',hours:13+46/60,rate:0}))
  await page.waitForFunction(()=>region.marina.ferries.second>49550&&document.getElementById('locality').textContent.includes('13:52'))
  const underway=await stage('crossing','Skip to Devonport')
  assert.ok(underway.aboard&&underway.x>2350&&underway.x<3350)
  assert.ok(Math.abs(underway.yaw-aboard.yaw)>1)
  const step=await page.evaluate(()=>pilot.advance(.14,.08).d)
  assert.ok(step>.14,'walk around on a moving hull')
  await press()
  const arrived=await stage('arrival','Get off at Devonport')
  assert.ok(arrived.aboard&&arrived.x>4090)
  await press()
  const wharf=await stage('ashore','Board 14:00 to Downtown')
  assert.equal(wharf.aboard,false)
  assert.ok(Math.hypot(wharf.x-4103.44,wharf.z+2520.99)<.85)
  assert.ok(-Math.sin(wharf.yaw)>.96,'look up the ramp on arrival')
  const walked=await page.evaluate(()=>{
    const p=view.camera.position,[u,v]=region.toRegion(p.x,p.z)
    const [x,z]=region.toLocal(u+5,v+.2)
    return pilot.advance(x-p.x,z-p.z).d
  })
  assert.ok(walked>4.8,'walk clear of the gangway')
  await page.keyboard.press('g')
  await page.locator('#address').fill('devonport ferry')
  await page.waitForFunction(()=>document.querySelector('#results button b')?.textContent==='Devonport Ferry Terminal')
  assert.equal(await page.locator('#results').getByText('Devonport Ferry Terminal',{exact:true}).count(),1)
  await page.locator('#address').fill('Downtown ferry terminal pier 2')
  await page.waitForFunction(()=>document.querySelector('#results button b')?.textContent==='Downtown Ferry Terminal Pier 2')
  if(out)await page.screenshot({path:join(out,'map.jpg'),quality:94})
  await page.locator('#results button').first().click()
  await page.waitForSelector('#atlas',{state:'hidden'})
  await button.waitFor({state:'visible'})
  assert.ok((await button.textContent()).includes('Devonport'))
  assert.deepEqual(errors,[])
  console.log(touch?'Touch':'Keyboard','boarding, motion, walking, skip, exit and searchable piers passed')
}finally{
  await browser.close()
}
