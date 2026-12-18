import {installManualFrames} from './webgpu-frames.mjs'
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const host=process.env.URL||pathToFileURL(resolve('Auckland.html')).href
const q=Number(process.env.Q??1)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:1120,height:700},reducedMotion:'reduce'})
  page.on('pageerror',e=>errors.push(e.stack||e.message))
  page.on('console',m=>{
    if(m.type()==='error'||/GPUValidationError|Could not capture/.test(m.text())){
      errors.push(m.text().slice(0,500))
      m.args()[0]?.evaluate(x=>x?.stack).then(value=>{if(value)console.error(value)}).catch(()=>{})
    }
  })
  await page.addInitScript(installManualFrames)
  await page.goto(host+'?debug&q='+q+'&weather=original&here=844,147,-1.707,-.11&traffic=0&probes=0')
  const ready=async()=>{
    await page.waitForFunction(()=>window.pilot&&window.region&&!document.querySelector('#loading')&&
      !region.queue.length&&!region.pending.size&&!region.ready.length||
      document.querySelector('#status')?.textContent.includes('Unable'),null,{timeout:120000})
    assert.deepEqual(errors,[])
  }
  await ready()
  const street=await page.evaluate(()=>manualFrames(async()=>{
    const {climate,weather,uniforms,renderer,info}=view
    const {rainBox,rainCapture,rainExtent,rainImage}=uniforms
    const initial=[info.drops,rainCapture.value===null,rainImage.value===null]
    climate.set({weather:'rain',date:'2026-12-18',hours:14,immediate:true})
    view.draw()
    const drops=info.drops
    const capture=rainCapture.value.renderTarget
    const size=capture.width
    const data=new Uint8Array(4*size*size)
    await view.gpu.read(capture,0,0,size,size,data)
    const at=(east,north)=>{
      const [x,z]=region.toLocal(east,north)
      const box=rainBox.value
      const u=Math.floor((.5+(x-box.x)*box.z)*size)
      const v=Math.floor((.5-(z-box.y)*box.z)*size)
      const i=(v*size+u)*4
      return data[i]+data[i+1]/255+box.w-view.camera.position.y
    }
    let channels=0
    for(let i=3;i<data.length;i+=4)if(data[i]>200)channels++
    const heights=[at(844,147),at(844,150.4),at(844,154)]
    const cache=rainImage.value.renderTarget
    const patch=info.hdr?new Uint16Array(4*8*8):new Uint8Array(4*8*8)
    await view.gpu.read(cache,cache.width>>1,cache.height>>2,8,8,patch)
    const finite=!info.hdr||patch.every(half=>(half&0x7c00)!==0x7c00)
    const image=patch.some((v,k)=>k%4!==3&&v!==0)
    const depth=patch.some((v,k)=>k%4===3&&v!==0)
    const counts=[]
    const limit=view.gpu.limits.maxSampledTexturesPerShaderStage
    for(const {program} of renderer.info.programs){
      for(const stage of program.stages??[]){
        if(stage.textures.some(t=>t.name==='rainImage'))counts.push(stage.textures.length)
      }
    }
    const captures=info.rainCaptures
    const drift=view.scene.getObjectByName('Auckland rainfall').material.uniforms.rainOffset.value
    const previous=drift.clone()
    climate.advance(.116)
    view.draw()
    const travel=drift.distanceTo(previous)
    const reuse=captures===info.rainCaptures
    climate.set({weather:'squall',immediate:true})
    view.draw()
    const peak=info.drops
    climate.set({weather:'clear'})
    climate.advance(8)
    view.draw()
    const drying=[info.drops,weather.wetness.value]
    climate.set({weather:'rain',hours:22,immediate:true})
    view.draw()
    return {initial,drops,heights,channels,counts,limit,finite,image,depth,travel,reuse,peak,drying,
      extent:rainExtent.value.toArray(),error:view.gpu.stats.active?view.gpu.stats.errors.length+view.gpu.stats.missed:-1}
  }))
  console.log('Wet pavement and shelter on Karangahape Road',street)
  assert.deepEqual(street.initial,[0,true,true])
  assert.ok(street.heights[0]<-1&&street.heights[0]>-2)
  assert.ok(street.heights[1]>.34&&street.heights[1]<4)
  assert.ok(street.heights[2]>5&&street.channels>100)
  assert.ok(street.finite&&street.image&&street.depth)
  assert.ok(street.extent.every(n=>n>300))
  assert.ok(street.counts.length&&street.counts.every(n=>n<=street.limit))
  assert.ok(street.drops>0&&street.peak>street.drops&&street.travel>.1&&street.reuse)
  assert.ok(street.drying[0]===0&&street.drying[1]>.1&&street.drying[1]<1)
  assert.equal(street.error,0)

  // Capture a whole view and a four-tile view with the very same rain
  // clock. The safety border cannot depend on a neighbouring tile's light.
  await page.evaluate(()=>view.lamps.ready)
  const film=await page.evaluate(async()=>{
    const time=view.weather.weatherTime.value
    const shot=limit=>pilot.capture('jpg',{edge:768,samples:3,limit,gainMap:false})
    const a=await shot(900),b=await shot(430)
    const elapsed=view.weather.weatherTime.value-time
    const {width,height}=a
    async function pixels(file){
      const image=await createImageBitmap(file.blob)
      const canvas=new OffscreenCanvas(width,height)
      const ctx=canvas.getContext('2d')
      ctx.drawImage(image,0,0)
      image.close()
      return ctx.getImageData(0,0,width,height).data
    }
    const [one,many]=await Promise.all([pixels(a),pixels(b)])
    let border=0,body=0,n=0,m=0
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const edge=Math.abs(x-width/2)<4||Math.abs(y-height/2)<4
      for(let c=0;c<3;c++){
        const k=4*(x+y*width)+c,d=(one[k]-many[k])**2
        if(edge){border+=d;n++}
        else{body+=d;m++}
      }
    }
    return {width,height,elapsed,body:Math.sqrt(body/m),border:Math.sqrt(border/n)}
  })
  console.log('Night rain in a four-tile photograph',film)
  assert.equal(film.elapsed,0)
  assert.ok(film.body<6&&film.border<7&&film.width===768&&film.height===480)

  await page.evaluate(()=>pilot.waypoint(0))
  await ready()
  const trees=await page.evaluate(()=>manualFrames(async()=>{
    view.climate.set({weather:'rain',hours:12,immediate:true})
    const {camera,uniforms}=view
    camera.fov=120
    camera.rotation.x=1.26
    camera.updateProjectionMatrix()
    view.draw()
    const map=uniforms.rainCapture.value.renderTarget
    const pixel=new Uint8Array(4)
    await view.gpu.read(map,map.width>>1,map.height>>1,1,1,pixel)
    view.climate.set({weather:'original'})
    view.draw()
    const rain=view.scene.getObjectByName('Auckland rainfall')
    return {canopy:pixel[2]/5,reset:!rain.visible&&view.info.drops===0,error:view.gpu.stats.active?view.gpu.stats.errors.length+view.gpu.stats.missed:-1}
  }))
  console.log('Looking up through Picton Street trees',trees)
  assert.ok(trees.canopy>3&&trees.reset)
  assert.equal(trees.error,0)
  assert.deepEqual(errors,[])
}finally{
  if(errors.length)console.error(errors.slice(0,4))
  await browser.close()
}
