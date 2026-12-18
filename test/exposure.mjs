// Turn from the shaded street towards the bright gap at Paget Street.
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const url=process.env.URL||pathToFileURL(resolve('Auckland.html')).href
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:1350,height:900},reducedMotion:'reduce'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  await page.goto(url+'?debug&q=1&pose=.2,-7.3,-1.57,-.224')
  await page.waitForFunction(()=>window.view?.info?.sample===9,null,{timeout:90000})
  const frames=await page.evaluate(()=>{
    const samples=[]
    function turn(t){
      view.camera.rotation.set(-.224+.718*t,-1.57+1.5*t,0,'YXZ')
      view.draw(0,1/60)
      samples.push(view.meter.diagnostics().exposure)
    }
    for(let k=0;k<48;k++)turn(k/47)
    for(let k=0;k<60;k++)turn(1)
    for(let k=0;k<48;k++)turn(1-k/47)
    for(let k=0;k<60;k++)turn(0)
    return samples
  })
  assert.equal(frames.length,216)
  const delta=Math.max(...frames.slice(1).map((v,i)=>Math.abs(Math.log2(v/frames[i]))))
  const spread=Math.max(...frames)-Math.min(...frames)
  const stable=frames.slice(95,108)
  const fluctuation=Math.max(...stable)-Math.min(...stable)
  console.log('Exposure range',Math.min(...frames),Math.max(...frames),'largest change in stops',delta,'rest variation',fluctuation)
  assert.ok(frames.every(x=>x>=.83&&x<=2.06))
  assert.ok(spread>.36&&delta<.158&&fluctuation<.03)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
