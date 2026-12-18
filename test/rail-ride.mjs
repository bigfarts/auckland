// Start the application first. URL selects a dev server, OUT optionally
// saves New Lynn, the moving saloon and Avondale screenshots.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'

const url=new URL(process.env.URL||'http://127.0.0.1:5196/')
url.search='?debug&q=0&probes=0&traffic=still&weather=broken&date=2027-02-15'+
  '&here=-5876.223,5705.295,1.368,-.07&hour=13.416'
const moving=process.argv.includes('--motion')
const touch=process.argv.includes('--touch')
if(!moving)url.searchParams.set('trains','still')
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:['--enable-gpu','--ignore-gpu-blocklist','--enable-webgl']})
const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:978,height:628},
  reducedMotion:'reduce',isMobile:touch,hasTouch:touch})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(/Shader Error|VALIDATE_STATUS|shader failed/i.test(e.text()))errors.push(e.text())})
page.setDefaultTimeout(48000)
const key=k=>page.keyboard.press(k)
const button=page.locator('#ride')
const message=needle=>page.waitForFunction(s=>{
  const b=document.getElementById('ride')
  return b&&!b.hidden&&b.innerText.includes(s)
},needle)
const title=()=>page.locator('#street').innerText()
const time=hours=>page.evaluate(hours=>{view.climate.set({hours})},hours)
const snap=async name=>{
  if(!process.env.OUT)return
  await page.waitForFunction(name=>(region.trains.aboard||view.info.sample>=view.samples)&&
    (name!=='avondale'||region.stationBoards.active.size&&!region.loading&&!region.queue.length&&
      !region.pending.size&&!region.ready.length),name)
  await mkdir(process.env.OUT,{recursive:true})
  await page.screenshot({path:join(process.env.OUT,name+(touch?'-touch':'')+'.jpg'),quality:94})
}
async function controls(){
  assert.ok(await button.evaluate(b=>{
    const map=document.getElementById('miniFrame')
    if(map.hidden)return false
    const r=b.getBoundingClientRect(),m=map.getBoundingClientRect()
    return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
      (m.bottom<r.top||m.left>r.right||m.right<r.left||m.top>r.bottom)
  }),'Train prompt clears the minimap and stays inside the screen')
}

try{
  await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:128000})
  await page.waitForFunction(()=>window.pilot&&window.region?.trains?.table,null,{timeout:128000})
  await message('Jump')
  assert.equal(await page.evaluate(()=>region.trains.mode),'still')
  if(touch){
    for(const [width,height] of [[320,568],[820,390],[390,844]]){
      await page.setViewportSize({width,height})
      await controls()
    }
  }
  await key('t')
  await page.locator('#climatePanel').waitFor({state:'visible'})
  await key('b')
  await key('Escape')
  await page.locator('#climatePanel').waitFor({state:'hidden'})
  await key('g')
  const map=page.locator('#atlas')
  await map.waitFor({state:'visible'})
  await key('b')
  await key('Escape')
  // Safari and Chromium can use the first Escape to clear a search.
  if(await map.isVisible())await key('Escape')
  await map.waitFor({state:'hidden'})
  assert.ok((await button.innerText()).includes('Jump'))
  if(touch)await button.tap()
  else await key('b')
  await message('Board')
  await controls()
  if(!touch)assert.ok(await button.evaluate(b=>b.children[2].getBoundingClientRect().left>
    b.children[1].getBoundingClientRect().right),'Key legend clears the destination')
  await snap('new-lynn')
  if(touch)await button.tap()
  else await button.click()
  await message('Get off')
  assert.equal(await title(),'New Lynn Station')
  const diagram=await page.evaluate(()=>{
    const map=region.trains.fleet.labels.network.image
    const c=map.getContext('2d')
    const rgb=(x,y)=>[...c.getImageData(x,y,1,1).data].slice(0,3)
    return [map.width,map.height,rgb(176,489),rgb(1711,515),rgb(3833,489),rgb(271,139)]
  })
  assert.deepEqual(diagram,[4096,816,[151,201,61],[0,174,239],[213,41,35],[249,249,245]],
    'The overhead diagram shows East West, Onehunga West and South City on clean white stock')
  assert.equal(await page.evaluate(()=>region.trains.mode),moving?'on':'still')
  await key('Escape')
  assert.equal(await page.evaluate(()=>region.trains.aboard.trip.id),956)
  await time(13.476)
  await message('Get off at Avondale')
  assert.equal(await title(),'To Manukau')
  await snap('eastbound')
  if(touch)await button.tap()
  else await key('b')
  await message('Stay aboard')
  await time(13.529)
  await message('Board')
  assert.equal(await page.evaluate(()=>region.trains.aboard),null)
  assert.match(await title(),/^Avondale Station/)
  await controls()
  await snap('avondale')
  await key('b')
  await message('Get off')
  await time(13.54)
  await message('Get off at')
  await key('v')
  await page.waitForFunction(()=>pilot.travel.flying&&!region.trains.aboard)
  assert.equal(await button.isVisible(),false)
  assert.equal(await page.evaluate(()=>region.trains.mode),'still')
  assert.notEqual(await title(),'To Manukau')
  assert.deepEqual(errors,[])
  console.log('Auckland rail HUD, controls, boarding, automatic exit and flight detach passed')
}finally{
  await page.close()
  await browser.close()
}
