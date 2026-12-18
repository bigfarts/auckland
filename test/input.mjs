import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:process.env.HEADED!=='yes',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 page.on('pageerror',e=>console.log(e.message))
 page.on('console',m=>console.log(m.text().slice(0,320)))
 await page.goto((process.env.URL||'http://127.0.0.1:5196/')+'?debug')
 await page.waitForFunction(()=>window.view)
 await page.evaluate(()=>{
   const request=Element.prototype.requestPointerLock
   Element.prototype.requestPointerLock=function(...args){
     const result=request?.apply(this,args)
     result?.catch(e=>console.log(e.name,e.message))
     return result
   }
   document.addEventListener('pointerlockchange',()=>console.log('Lock state',!!document.pointerLockElement))
   document.addEventListener('pointerlockerror',()=>console.log('Failed lock'))
 })
 await page.click('#start')
 await page.waitForTimeout(800)
 console.log('Lock info',await page.evaluate(()=>[document.hasFocus(),!!document.pointerLockElement,document.querySelector('#notice').innerText]))
 const yaw=await page.evaluate(()=>view.camera.rotation.y)
 if(await page.evaluate(()=>!!document.pointerLockElement||document.querySelector("#walk").classList.contains("follow"))){
   await page.mouse.move(640,400)
   await page.mouse.move(760,360,{steps:8})
   await page.keyboard.press("Escape")
 }else{
   await page.mouse.move(630,400)
   await page.mouse.down()
   await page.mouse.move(760,340,{steps:10})
   await page.mouse.up()
 }
 await page.waitForTimeout(250)
 const dir=await page.evaluate(()=>view.camera.rotation.y)
 assert.ok(Math.abs(dir-yaw)>.1)
 console.log('Look passed',yaw,dir)
}finally{await browser.close()}
