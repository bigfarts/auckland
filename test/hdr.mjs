import {installManualFrames} from './webgpu-frames.mjs'
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=process.env.URL||pathToFileURL(resolve('Auckland.html')).href
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:1500,height:1000},reducedMotion:'reduce'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(installManualFrames)
  await page.goto(root+'?debug&q=1')
  await page.waitForFunction(()=>window.view?.info?.sample>=9,undefined,{timeout:90000})
  // This first pose includes the nearly perpendicular door reflection that
  // used to generate invalid half floats on samples four, six and eight.
  for(const pose of [[-15.51,1.64,3.12,-.12],[-28.952,-.341,-1.568,-.005],
      [-11,-2.8,0,.61],[10.92,-65.7,-1.435,.064],[61.5,13,3.1,.12]]){
    await page.evaluate(pose=>go(...pose),pose)
    await page.waitForTimeout(470)
    const result=await page.evaluate(()=>manualFrames(async()=>{
      const {renderer,camera}=view,render=renderer.render
      let bad=0,bright=0,n=0,pixels,snapshot
      renderer.render=function(scene,eye){
        render.call(this,scene,eye)
        if(eye!==camera)return
        const target=renderer.getRenderTarget()
        const size=target.width*target.height*4
        if(pixels?.length!==size)pixels=new Uint16Array(size)
        snapshot=view.gpu.read(target,0,0,target.width,target.height,pixels)
      }
      try{for(let i=0;i<12;i++){
        snapshot=null
        view.draw(i)
        if(!snapshot)throw Error('Missing camera pass')
        await snapshot
        const size=pixels.length
        for(let i=0;i<size;i+=4)for(let k=i;k<i+3;k++){
          const v=pixels[k]
          if((v&0x7c00)===0x7c00)bad++
          if(v>0x3c00&&v<0x7c00)bright++
        }
        n++
      }}finally{renderer.render=render}
      return {bad,bright,n,hdr:view.info.hdr}
    }))
    console.log('Camera',pose,result)
    assert.equal(result.n,12)
    assert.ok(result.hdr&&result.bright>0)
    assert.equal(result.bad,0)
  }
  assert.deepEqual(errors,[])
  console.log('HDR buffer checks passed')
}finally{await browser.close()}
