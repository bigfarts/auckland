import {chromium} from 'playwright-core'
import {resolve,relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {checkGainMap,checkEXR} from './film.mjs'
import {mkdir,readFile,readdir,stat} from 'node:fs/promises'

const url=process.env.URL||pathToFileURL(resolve('Auckland.html')).href
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
try{
  await mkdir('screens',{recursive:true})
  const page=await browser.newPage({viewport:{width:1350,height:900},acceptDownloads:true,reducedMotion:'reduce'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if(m.type()==='error'||/Multiple instances|obsolete|Could not capture/.test(m.text()))errors.push(m.text().slice(0,350))
  })
  if(url.startsWith('file:'))page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const ready=()=>page.waitForFunction(()=>window.view&&view.info.sample===view.samples,null,{timeout:90000})
  await page.goto(url+'?debug&q=1'+(process.env.OPTIONS||''))
  await ready()
  const viewport=()=>page.evaluate(()=>[...view.camera.position.toArray(),view.camera.fov,view.camera.aspect,
    view.renderer.domElement.width,view.renderer.domElement.height,view.uniforms.linearOutput.value])
  const origin=await viewport()
  if(url.startsWith('file:')){
    const check=await page.evaluate(async()=>{
      const link=Array.from(document.links).find(l=>l.textContent==='Full credits')
      const text=await (await fetch(link.href)).text()
      const unopened=Array.from(document.querySelectorAll('script[data-file]'))
      const element=unopened[0],sample=element?.dataset.file
      const data=sample&&await (await fetch(localAssets[sample])).blob()
      return {unopened:unopened.length,all:Object.keys(localAssets).sort(),sample,
        size:data?.size,released:element&&!element.isConnected,
        notices:text.includes('THIRD-PARTY ASSET ATTRIBUTION')&&text.includes('README - Passenger Car Models')}
    })
    // Check the current manifest. The opening frame lives in the image
    // element and no longer needs a second entry in the blob catalogue.
    const entries=await readdir('public/assets',{recursive:true,withFileTypes:true})
    const assets=entries.filter(e=>e.isFile()&&e.name!=='opening.jpg')
      .map(e=>relative('public/assets',resolve(e.parentPath,e.name)).replaceAll('\\','/')).sort()
    assert.deepEqual(check.all,assets)
    assert.ok(check.unopened>0&&check.unopened<assets.length&&check.notices&&check.released)
    assert.equal(check.size,(await stat(resolve('public/assets',check.sample))).size)
    console.log('Embedded assets',assets.length,'unopened',check.unopened)
  }
  const report=await page.evaluate(async()=>{
    async function shoot(limit){
      const {blob,width,height,focus}=await capture('jpg',{edge:1104,limit,samples:12})
      const image=await createImageBitmap(blob)
      const canvas=document.createElement('canvas')
      canvas.width=width;canvas.height=height
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      ctx.drawImage(image,0,0)
      const pixels=ctx.getImageData(0,0,width,height).data
      image.close()
      return {pixels,width,height,focus}
    }
    const a=await shoot(1152),b=await shoot(584)
    let near=0,other=0,n=0,m=0
    for(let j=0;j<a.height;j++)for(let i=0;i<a.width;i++){
      const border=Math.abs(i-a.width/2)<4||Math.abs(j-a.height/2)<4
      const k=4*(j*a.width+i)
      for(let c=0;c<3;c++){
        const diff=(a.pixels[k+c]-b.pixels[k+c])**2
        if(border){near+=diff;n++}
        else{other+=diff;m++}
      }
    }
    return {w:a.width,h:a.height,focus:a.focus,edges:Math.sqrt(near/n),body:Math.sqrt(other/m)}
  })
  console.log('Tile comparison',report)
  assert.ok(report.edges<5&&report.body<5&&report.h===736&&report.w===1104)
  await ready()
  assert.deepEqual(await viewport(),origin)
  const file=page.waitForEvent('download',{timeout:90000})
  await page.keyboard.press('j')
  const photo=await file
  assert.ok(photo.suggestedFilename().endsWith('.jpg'))
  await photo.saveAs('screens/photo.jpg')
  assert.deepEqual(checkGainMap(await readFile('screens/photo.jpg')),[3840,2560])
  const waitNegative=page.waitForEvent('download',{timeout:90000})
  await page.keyboard.press('p')
  const savedLinear=await waitNegative
  assert.ok(savedLinear.suggestedFilename().endsWith('.exr'))
  await savedLinear.saveAs('screens/view.exr')
  assert.deepEqual(checkEXR(await readFile('screens/view.exr')),[3840,2560])
  await ready()
  assert.deepEqual(await viewport(),origin)
  const dims=await page.evaluate(async()=>{
    const {blob,focus}=await capture('jpg',{edge:769,samples:6})
    const bitmap=await createImageBitmap(blob)
    return [bitmap.width,bitmap.height,focus]
  })
  assert.deepEqual(dims.slice(0,2),[769,513])
  await page.keyboard.press('h')
  await page.locator('#tabOptions').click()
  await page.locator('#jpeg').click()
  await page.waitForSelector('body.capturing',{state:'attached'})
  await page.keyboard.press('Escape')
  await page.waitForSelector('body.capturing',{state:'detached'})
  await ready()
  assert.ok((await page.locator('#notice').textContent()).includes('cancelled'))
  assert.deepEqual(await viewport(),origin)
  await page.keyboard.press('p')
  await page.waitForSelector('body.capturing',{state:'attached'})
  await page.keyboard.press('Escape')
  await page.waitForSelector('body.capturing',{state:'detached'})
  await ready()
  assert.match(await page.locator('#notice').textContent(),/cancelled/)
  assert.deepEqual(await viewport(),origin)
  await page.keyboard.press('2')
  await page.waitForFunction(()=>document.getElementById('street').textContent==='Alma Street')
  await ready()
  const info=await page.evaluate(()=>{
    const {x,z}=view.camera.position
    return {pose:region.toRegion(x,z),blocks:region.groups.size,faces:view.info.triangles,
      error:view.gpu.stats.active?view.gpu.stats.errors.length+view.gpu.stats.missed:-1}
  })
  assert.ok(Math.hypot(info.pose[0]+105.4,info.pose[1]+3563.13)<1)
  assert.ok(info.blocks>100&&info.faces>1000000)
  assert.equal(info.error,0)
  assert.deepEqual(errors,[])
  console.log('Photo capture, cancellation, camera restore and resuming the walk passed')
}finally{
  if(errors.length)console.error(errors.slice(0,5))
  await browser.close()
}
