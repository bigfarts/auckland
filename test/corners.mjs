import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {ridgeRoutes} from './routes.mjs'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:1260,height:840},reducedMotion:'reduce'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if(m.type()==='error'||/stale|outdated|unavailable/i.test(m.text()))errors.push(m.text().slice(0,260))
  })
  const root=process.env.URL||pathToFileURL(resolve('Auckland.html')).href
  await page.goto(root+'?debug&q=1&'+(process.env.OPT||''))
  await page.waitForFunction(()=>window.view?.info?.sample===9,null,{timeout:90000})
  await page.keyboard.press('i')
  for(const path of ridgeRoutes){
    // Begin just inside Picton, then steer across the junction with the
    // same W key and captured mouse drag used during a normal walk.
    await page.evaluate(([[x,z],[a,b]])=>go(x,z,Math.atan2(x-a,z-b),-.07),path)
    await page.waitForTimeout(300)
    await page.mouse.move(650,415)
    await page.mouse.down()
    await page.keyboard.down('w')
    const result=await page.evaluate(async stops=>{
      const canvas=document.querySelector('#walk'),p=view.camera.position
      let current=650,frame=0,limit=0,index=1,covered=0,peak=0
      let x=p.x,z=p.z,y=p.y
      const start=performance.now(),frameTimes=[]
      let prev=start
      while(index<stops.length&&performance.now()-start<55000){
        const time=await new Promise(requestAnimationFrame)
        const travelled=Math.hypot(p.x-x,p.z-z)
        if(frame>10)frameTimes.push(time-prev)
        prev=time
        peak=Math.max(peak,Math.abs(p.y-y))
        covered+=travelled
        frame++
        x=p.x;z=p.z;y=p.y
        limit=travelled<.0001?limit+1:0
        if(limit>45)break
        let [a,b]=stops[index]
        if(Math.hypot(x-a,z-b)<.174){
          if(++index>=stops.length)break
          ;[a,b]=stops[index]
        }
        const turn=Math.atan2(x-a,z-b)-view.camera.rotation.y
        const dx=Math.atan2(Math.sin(turn),Math.cos(turn))
        current-=dx/(.00215*1.84)
        canvas.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',pointerId:1,
          clientX:current,clientY:415,bubbles:true,buttons:1}))
      }
      const name=document.querySelector('#street').textContent
      const elapsed=(performance.now()-start)*.001
      return {name,index,x,z,covered,peak,elapsed,frames:frame,fps:frame/elapsed}
    },path)
    await page.keyboard.up('w')
    await page.mouse.up()
    console.log('Ponsonby corner',result)
    assert.equal(result.index,path.length)
    assert.equal(result.name,'Ponsonby Road')
    assert.ok(result.covered>28)
    assert.ok(result.peak<.07)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
