// Check the signal delivered to the compositor. A headless browser does
// not measure peak panel luminance or real monitor headroom.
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
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))})
  if(root.startsWith('file:'))page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const ready=()=>page.waitForFunction(()=>window.view&&view.info.sample===view.samples,null,{timeout:90000})
  await page.goto(root+'?debug&q=1&display=hdr'+(process.env.OPTIONS||''))
  await ready()
  await page.waitForFunction(()=>view.info.displayHDR)
  const measure=async()=>{
    const result=await page.evaluate(async()=>{
      const output=view.renderer.domElement
      const config=output.getContext('webgpu').getConfiguration()
      const bits=new Uint16Array(output.width*output.height*4)
      const frame=view.draw(0)
      await view.gpu.read(null,0,0,output.width,output.height,bits)
      const data=new Float16Array(bits.buffer)
      const sample=[0,0,0]
      let high=0,peak=0
      for(let i=0;i<data.length;i+=4){
        const v=Math.max(data[i],data[i+1],data[i+2])
        peak=Math.max(peak,v)
        if(v>1)high++
        if(i%128===0)for(let j=0;j<3;j++)sample[j]+=data[i+j]
      }
      const size=[output.width,output.height]
      return {peak,high,sample,format:config.format,mode:config.toneMapping.mode,
        half:view.gpu.hdr&&view.info.displayHDR,error:view.gpu.stats.active?view.gpu.stats.errors.length+view.gpu.stats.missed:-1,
        size,source:[frame.width,frame.height]}
    })
    console.log('Extended range',result.size,result.peak,result.high)
    assert.equal(result.error,0)
    assert.deepEqual(result.size,result.source)
    assert.equal(result.format,'rgba16float')
    assert.equal(result.mode,'extended')
    assert.ok(result.half&&result.peak>1.08&&result.peak<2.25&&result.high>100)
    assert.ok(result.sample.every(v=>v>0&&Number.isFinite(v)))
  }
  await measure()
  await page.setViewportSize({width:1217,height:787})
  await page.waitForTimeout(300)
  await ready()
  await measure()
  await page.keyboard.press('h')
  await page.locator('#tabOptions').click()
  const toggle=page.locator('#displayHDR')
  await toggle.uncheck()
  await ready()
  assert.ok(await page.evaluate(async()=>{
    const {gpu,renderer}=view
    const canvas=renderer.domElement
    const config=canvas.getContext('webgpu').getConfiguration()
    view.draw(0)
    const image=new Uint8Array(32*32*4)
    await gpu.read(null,(canvas.width>>1)-16,(canvas.height>>1)-16,32,32,image)
    return !view.info.displayHDR&&!gpu.hdr&&gpu.stats.active&&!gpu.stats.errors.length&&
      config.format===navigator.gpu.getPreferredCanvasFormat()&&config.toneMapping?.mode!=='extended'&&
      image.some((v,i)=>i%4!==3&&v>0)
  }))
  await toggle.check()
  await ready()
  await measure()
  await page.keyboard.press('Escape')
  await page.keyboard.press('6')
  await page.waitForTimeout(350)
  await ready()
  await measure()
  assert.deepEqual(errors,[])
}finally{
  if(errors.length)console.error(errors.slice(0,3))
  await browser.close()
}
