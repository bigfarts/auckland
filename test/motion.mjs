// A diagonal walk faces the car while travelling parallel to the kerb.
// Read a few real motion frames before the browser clears the drawing buffer.
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const root=process.env.URL||pathToFileURL(resolve('Auckland.html')).href
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-webgl']})
const page=await browser.newPage({viewport:{width:1536,height:960}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
try{
  await mkdir('screens',{recursive:true})
  await page.goto(root+'?debug&q=1&display=sdr&pose=-24,1.24,-2.35619449,-.16')
  await page.waitForFunction(()=>window.view?.info.sample>=9,undefined,{timeout:90000})
  const state=await page.evaluate(()=>[view.info.hdr,view.info.traced,view.info.bark])
  assert.deepEqual(state,[true,true,true])
  for(const key of ['a','w','Shift'])await page.keyboard.down(key)
  const frames=await page.evaluate(async()=>{
    const images=[]
    let n=0
    while(images.length<7&&n++<500){
      await new Promise(requestAnimationFrame)
      const {x,z}=view.camera.position
      if(x< -22+images.length*1.62)continue
      images.push({x,z,temporal:view.info.temporal,
        data:view.renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]})
    }
    return images
  })
  for(const key of ['a','w','Shift'])await page.keyboard.up(key)
  for(const [i,frame] of frames.entries()){
    console.log('frame',i,'x',frame.x.toFixed(2),'z',frame.z.toFixed(2),'temporal',frame.temporal,frame.data.length)
    assert.ok(Math.abs(frame.z-1.24)<.43&&frame.temporal)
    assert.ok(frame.data.length>90000)
    await writeFile('screens/moving-'+i+'.jpg',Buffer.from(frame.data,'base64'))
  }
  assert.equal(frames.length,7)
  assert.deepEqual(errors,[])
  console.log('Moving camera and temporal resolve passed')
}finally{await browser.close()}
