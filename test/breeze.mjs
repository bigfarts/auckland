// Measure stability above and below the horizon with the camera at rest.
import {installScreenCapture} from './webgpu-frames.mjs'
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const root=process.env.URL||pathToFileURL(resolve('Auckland.html')).href
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'no-preference'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))})
  const url=new URL(root)
  url.searchParams.set('debug','')
  url.searchParams.set('q','1')
  url.searchParams.set('display','sdr')
  await page.addInitScript(installScreenCapture)
  await page.goto(url.href)
  await page.waitForFunction(()=>window.view?.info?.breeze>=12,null,{timeout:90000})
  const {status,pixels}=await page.evaluate(async()=>{
    const frames=[],seen=new Set()
    const colours=()=>new Uint8Array(256*120*4)
    const error=(a,b)=>{
      let sum=0
      for(let i=1;i<a.length;i+=4)sum+=Math.abs(a[i]-b[i])
      return sum*4/a.length
    }
    let last=0
    const wing=()=>new Uint8Array(96*64*4)
    while(frames.length<50){
      await new Promise(requestAnimationFrame)
      const t=view.info.breeze
      if(!t||last===t)continue
      last=t
      seen.add(t)
      const leaves=colours(),paving=colours(),panel=wing(),wagon=wing()
      // Enqueue all four samples before yielding this animation frame.
      await Promise.all([
        view.gpu.read(null,592,726,256,120,leaves),
        view.gpu.read(null,592,92,256,120,paving),
        view.gpu.read(null,1156,279,96,64,panel),
        view.gpu.read(null,259,264,96,64,wagon)
      ])
      frames.push({leaves,paving,panel,wagon})
    }
    function sample(name,stride){
      const selected=frames.slice(stride)
      return selected.reduce((s,f,i)=>s+error(f[name],frames[i][name]),0)/selected.length
    }
    return {status:{count:seen.size,moving:view.info.movingLight,
      panelInstant:sample('panel',1),panelLong:sample('panel',26),wagonLong:sample('wagon',26),
      topInstant:sample('leaves',1),topLong:sample('leaves',26),
      streetInstant:sample('paving',1),streetLong:sample('paving',26)},
      pixels:await screenJPEG(.978)}
  })
  await mkdir('screens',{recursive:true})
  await writeFile('screens/resting.jpg',Buffer.from(pixels,'base64'))
  console.log('Subpixel positions and changes in green channel intensity',status)
  assert.equal(status.count,32)
  assert.ok(status.topInstant>0&&status.topLong>status.topInstant)
  assert.ok(status.streetInstant<2.7&&status.streetLong<3.2)
  assert.ok(status.topInstant<8)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
