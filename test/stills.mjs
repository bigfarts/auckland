import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'
import {viewpoints} from '../src/auckland/viewpoints.js'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
try{
  await mkdir('stills',{recursive:true})
  const page=await browser.newPage({viewport:{width:3840,height:2160},reducedMotion:'reduce',acceptDownloads:true})
  page.on('console',msg=>{if(msg.type()==='error'&&errors.length<4)errors.push(msg.text().slice(0,400))})
  page.on('request',r=>{if(r.url().startsWith('http')) errors.push(r.url())})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(resolve('Auckland.html')).href+'?debug&q=2')
  const ready=()=>page.waitForFunction(()=>window.view&&view.info.sample===view.samples,undefined,{timeout:60000})
  await ready()
  await page.evaluate(()=>pilot.waypoint(0))
  await ready()
  await page.keyboard.press('i')
  await page.waitForTimeout(600)
  await page.screenshot({path:'stills/Picton Street.jpg',quality:98})
  console.log('4K',await page.evaluate(()=>[view.renderer.domElement.width,view.renderer.domElement.height,view.info]))
  const saved=page.waitForEvent('download',{timeout:75000})
  await page.keyboard.press('p')
  const file=await saved
  await file.saveAs('stills/Picton Street.exr')
  console.log('OpenEXR saved')
  await ready()
  for(let n=1;n<viewpoints.length;n++){
    const {name}=viewpoints[n]
    await page.evaluate(n=>pilot.waypoint(n),n)
    await ready()
    await page.screenshot({path:'stills/'+name+'.jpg',quality:97})
  }
  assert.deepEqual(errors,[])
  console.log('Offline viewer passed')
}finally{
  if(errors.length)console.log(errors.slice(0,4))
  await browser.close()
}
