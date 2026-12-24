// The loading view is a 4K still of the current scene. It is
// removed as soon as the first real frames of the walk have resolved.
import {chromium} from 'playwright-core'
import {writeFile,rename,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const only=process.env.COVER_ONLY==='1'
import {openingFrame as frame} from '../src/auckland/panorama.js'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const errors=[]
  const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/Could not prepare the view|Local lighting unavailable|Bridge illumination unavailable|Berth survey unavailable/.test(m.text()))errors.push(m.text().slice(0,240))})
  const light=process.env.OPTIONS||(only?'&weather=broken&date=2027-02-11&hour=17:48':'')
  const start=only?'&here='+frame.join(','):''
  await page.goto((process.env.URL||'http://127.0.0.1:5196/')+'?debug&q=2'+light+start)
  await page.waitForFunction(()=>window.view,null,{timeout:90000})
  await page.addStyleTag({content:'#hud,#notice{display:none !important}'})
  await page.waitForSelector('#loading',{state:'detached'})
  const count=await page.locator('[data-place]').count()
  const files=new Map()
  async function settle(){
    await page.waitForFunction(()=>{
      const {horizon,marina}=region
      const {outlook,ortho}=horizon
      return !marina?.active&&!marina?.queue?.length&&ortho.running+ortho.queue.length===0&&
        outlook.pending.size+outlook.queue.length===0&&view.spanLight.spanReady.value
    },null,{timeout:75000})
    await page.waitForTimeout(334)
    await page.waitForFunction(()=>view.info.sample===view.samples,null,{timeout:60000})
  }
  for(let i=Number(process.env.FIRST||1);!only&&i<=count;i++){
    await page.evaluate(async i=>{
      await pilot.waypoint(i-1)
    },i)
    await settle()
    const image=await page.screenshot({type:'jpeg',quality:88})
    const thumb=await page.evaluate(async src=>{
      const frame=new Image()
      frame.src='data:image/jpeg;base64,'+src
      await frame.decode()
      const c=document.createElement('canvas')
      c.width=432;c.height=230
      const ctx=c.getContext('2d')
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(frame,0,-27,432,288)
      return c.toDataURL('image/jpeg',.88).split(',')[1]
    },image.toString('base64'))
    files.set('views/'+i+'.jpg',Buffer.from(thumb,'base64'))
  }
  // Render the Auckland-wide cover over the Waitematā. Keep the street
  // camera and its street-level walking constraints unchanged in the app.
  if(!process.env.FIRST||+process.env.FIRST===1){
    await page.setViewportSize({width:3840,height:2160})
    await page.evaluate(async pose=>{
      view.samples=47
      await pilot.visit({pose})
      view.refreshSun()
    },frame)
    await settle()
    const status=await page.evaluate(()=>({
      triangles:view.info.triangles,skyline:view.info.landmarks,boats:view.info.boats,
      crossing:view.info.bridgeSamples,missing:[...region.horizon.outlook.failed]
    }))
    console.log('Opening scene',status)
    assert.deepEqual(status.missing,[],errors.join('\n'))
    assert.ok(status.crossing>1000000&&status.boats>850&&status.skyline>20000)
    const image=await page.screenshot({type:'jpeg',quality:91})
    assert.ok(image.length>90000)
    files.set('opening.jpg',image)
  }
  assert.deepEqual(errors,[])
  await mkdir('public/assets/views',{recursive:true})
  for(const [name,data] of files){
    const dest='public/assets/'+name
    await writeFile(dest+'.building',data)
    await rename(dest+'.building',dest)
    console.log('Saved',name,data.length)
  }
}finally{await browser.close()}
