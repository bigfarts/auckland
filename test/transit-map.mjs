// Check the actual chart, minimap and DOM within the walk. A query
// originating in New Lynn exercises the separate New Lynn station model.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {railPlaces} from '../src/auckland/transit-map.js'
import {lineColours} from '../src/auckland/station-signs.js'

assert.equal(railPlaces.length,45)
const url=new URL(process.env.URL||'http://127.0.0.1:5196/')
url.search='?at=4&q=0&debug&traffic=still&date=2027-02-15&hour=13:28'
const out=process.env.OUT
if(out)await mkdir(out,{recursive:true})
const touch=process.argv.includes('--touch')
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:['--enable-gpu','--ignore-gpu-blocklist','--enable-webgl']})
try{
  const page=await browser.newPage({isMobile:touch,hasTouch:touch,reducedMotion:'reduce',
    viewport:touch?{width:390,height:844}:{width:1360,height:866}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(95000)
  const shot=async name=>{
    if(!out)return
    await page.waitForTimeout(185)
    await page.screenshot({path:join(out,name+'.jpg'),quality:95})
  }
  const input=page.locator('#address')
  const map=page.locator('#aucklandMap')
  const toggle=page.getByRole('switch',{name:'Transit',exact:true})
  const tick=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const markers=async (check='New Lynn Station')=>{
    await page.waitForFunction(want=>['minimap','aucklandMap'].every(name=>{
      const values=document.getElementById(name).dataset.transit
      return want?values?.includes(want):values===''
    }),check)
  }
  const getColours=which=>page.evaluate(({which,inks})=>{
    const c=document.getElementById(which),ctx=c.getContext('2d')
    const {data}=ctx.getImageData(0,0,c.width,c.height)
    const counts={}
    for(const [name,hex] of inks){
      const v=parseInt(hex.slice(1),16)
      let count=0
      for(let p=0;p<data.length;p+=4)if((data[p]<<16|data[p+1]<<8|data[p+2])===v)count++
      counts[name]=count
    }
    return counts
  },{which,inks:Object.entries(lineColours).map(([s,[col]])=>[s,col])})
  await page.goto(url.href)
  await page.waitForSelector('#loading',{state:'detached'})
  await page.locator('#openMini').click()
  await page.locator('#results button').first().waitFor()
  await markers()
  assert.ok(await toggle.isChecked())
  await shot('local')
  const mini=await getColours('minimap')
  assert.ok(mini['E-W']>20,'Green line is visible on New Lynn minimap')
  assert.ok((await getColours('aucklandMap'))['E-W']>20)
  // The current-location arrow occupies the centre. The stop glyph
  // shifts just to its right and should still select the exact platform.
  const position=await map.evaluate(c=>({x:c.clientWidth/2+26,y:c.clientHeight/2}))
  if(touch)await map.tap({position})
  else await map.click({position})
  assert.equal(await page.locator('#mapChoice').textContent(),'New Lynn Station')
  assert.equal(await page.locator('#mapAction').innerText(),'Go to platform')
  await toggle.click()
  await markers('')
  assert.equal((await getColours('minimap'))['E-W'],0)
  assert.equal((await getColours('aucklandMap'))['E-W'],0)
  await shot('streets')
  await toggle.click()
  await markers()
  await page.locator('#extent').click()
  await tick()
  const lines=await getColours('aucklandMap')
  console.log('Visible line pixels',lines)
  if(!touch)for(const [id,n] of Object.entries(lines))assert.ok(n>30,'Route displayed '+id)
  await shot('overview')
  await input.fill('train stations')
  await page.waitForFunction(()=>document.querySelectorAll('#results b').length===45)
  const results=await page.locator('#results b').allTextContents()
  assert.equal(results[0],'New Lynn Station')
  assert.deepEqual(new Set(results),new Set(railPlaces.map(p=>p.name)))
  await shot('stations')
  for(const term of ['Waitematā Station','Newmarket Station','Manukau Station','Te Waihorotiu Station']){
    await input.fill(term)
    await page.waitForFunction(t=>document.querySelector('#results b')?.textContent===t&&
      document.getElementById('aucklandMap').dataset.transit?.split('|').includes(t),term)
    await tick()
    await shot(term.split(' ')[0])
  }
  await page.locator('#walkHere').click()
  await page.waitForSelector('#atlas',{state:'hidden'})
  await page.waitForFunction(()=>document.getElementById('minimap').dataset.transit?.includes('Te Waihorotiu Station'))
  assert.match(await page.locator('#street').innerText(),/Te Waihorotiu/)
  await shot('platform')
  if(!touch){
    await page.keyboard.press('g')
    await toggle.click()
    await page.reload()
    await page.waitForSelector('#loading',{state:'detached'})
    await page.locator('#openMini').click()
    await markers('')
    assert.equal(await toggle.isChecked(),false,'remembers toggle across reload')
  }
  assert.deepEqual(errors,[])
  console.log('45 stations, marker hit testing, line colours, map layers and underground arrival passed')
}finally{
  await browser.close()
}
