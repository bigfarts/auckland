// Turn from the shaded street towards the bright gap at Paget Street.
import {installManualFrames} from './webgpu-frames.mjs'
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
  await page.addInitScript(installManualFrames)
  await page.goto(url+'?debug&q=1&pose=.2,-7.3,-1.57,-.224')
  await page.waitForFunction(()=>window.view?.info?.sample===9,null,{timeout:90000})
  const frames=await page.evaluate(()=>manualFrames(async()=>{
    const samples=[]
    async function turn(t){
      view.camera.rotation.set(-.224+.718*t,-1.57+1.5*t,0,'YXZ')
      view.draw(0,1/60)
      samples.push((await view.meter.diagnostics(true)).exposure)
    }
    for(let k=0;k<48;k++)await turn(k/47)
    for(let k=0;k<60;k++)await turn(1)
    for(let k=0;k<48;k++)await turn(1-k/47)
    for(let k=0;k<60;k++)await turn(0)
    return samples
  }))
  assert.equal(frames.length,216)
  const delta=Math.max(...frames.slice(1).map((v,i)=>Math.abs(Math.log2(v/frames[i]))))
  const spread=Math.max(...frames)-Math.min(...frames)
  const stable=frames.slice(95,108)
  const fluctuation=Math.max(...stable)-Math.min(...stable)
  console.log('Exposure range',Math.min(...frames),Math.max(...frames),'largest change in stops',delta,'rest variation',fluctuation)
  assert.ok(frames.every(x=>x>=.83&&x<=2.06))
  assert.ok(spread>.36&&delta<.158&&fluctuation<.03)
  await checkCards(page)
  assert.deepEqual(errors,[])
}finally{await browser.close()}

// Exercise the production shaders against a uniform radiance source.
// A one-pixel test card separates camera adaptation from scene motion.
async function meterCards(host){
  const T=await import(host+'/vendor/three/three.module.js')
  const {exposureMeter}=await import(host+'/src/exposure.js')
  const {renderer,gpu}=view
  const byte=T.UnsignedByteType
  async function card(type){
    const texel=new (type===byte?Uint8Array:Uint16Array)(4)
    const texture=new T.DataTexture(texel,1,1,T.RGBAFormat,type)
    const depthTexture=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1)
    depthTexture.needsUpdate=true
    const weather={sceneGrade:{value:new T.Vector3(.021,.033,.066)},nightLevel:{value:0}}
    const meter=exposureMeter(renderer,{texture,depthTexture},{value:null},weather,gpu)
    const camera=new T.PerspectiveCamera()
    const read=async()=>(await meter.diagnostics(true)).exposure
    function expose(radiance,material=1,night=0){
      weather.nightLevel.value=night
      for(let i=0;i<4;i++){
        const v=i===3?material:radiance
        texel[i]=type===byte?Math.round(v*255):T.DataUtils.toHalfFloat(v)
      }
      texture.needsUpdate=true
    }
    function jump(){
      meter.cut()
      meter.measure(camera,0,0)
      return read()
    }
    expose(.82)
    const bright=await jump()
    expose(.055)
    const dark=await jump()
    let largest=0,prev=dark
    expose(.82)
    for(let i=0;i<5;i++){
      if(i===0)camera.position.set(9,5.04,0)
      meter.measure(camera,.09,i)
      const e=await read()
      largest=Math.max(largest,Math.abs(Math.log2(e/prev)))
      prev=e
    }
    // Tiny per-frame changes must reach their destination even when
    // gain is stored in a normalized byte.
    for(let i=0;i<412;i++)meter.measure(camera,.008,0)
    const settled=await read()
    expose(.055)
    for(let i=0;i<412;i++)meter.measure(camera,.008,0)
    const returned=await read()
    const gains=[]
    for(const tag of [.625,.6171875,.28125,.27734375]){
      expose(.74,tag,1)
      gains.push(await jump())
    }
    return {bright,dark,largest,settled,returned,gains}
  }
  return manualFrames(async()=>{
    const saved=renderer.getRenderTarget()
    try{
      const rows=[await card(byte),await card(T.HalfFloatType)]
      const {active,missed,errors}=gpu.stats
      if(!active||missed||errors.length)throw Error('Meter pipeline failed '+errors.join(', '))
      return rows
    }finally{renderer.setRenderTarget(saved)}
  })
}
// Supply the source modules locally even when testing the offline HTML.
async function checkCards(page){
  // Reuse the live renderer and its checked WebGPU program table. Load
  // the test constructors locally even when the walk came from a file.
  const host='https://exposure.test'
  const modules=['/src/exposure.js','/vendor/three/Pass.js','/vendor/three/three.module.js','/vendor/three/three.core.js']
  await page.route(host+'/**',route=>{
    const path=new URL(route.request().url()).pathname
    if(!modules.includes(path))return route.abort()
    return route.fulfill({contentType:'application/javascript',path:resolve('.'+path),
      headers:{'Access-Control-Allow-Origin':'*'}})
  })
  for(const {bright,dark,largest,settled,returned,gains} of await page.evaluate(meterCards,host)){
    console.log('Meter calibration',bright,dark,'largest change',largest,'settled',settled,returned)
    assert.ok(bright<.86&&dark>2.)
    assert.ok(largest<.17)
    assert.ok(Math.abs(bright-settled)<.022&&Math.abs(dark-returned)<.031)
    assert.ok(gains[0]<.86&&gains[1]>2&&gains[2]<.86&&gains[3]>2)
  }
}
