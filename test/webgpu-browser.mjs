// Smoke-test the shipping renderer and the explicit unsupported state.
// Run after npm run offline, or set URL to a local or public deployment.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'

const url=new URL(process.env.URL||pathToFileURL(resolve('Auckland.html')))
url.searchParams.set('debug','')
if(!url.searchParams.has('q'))url.searchParams.set('q','1')
const browser=await chromium.launch({headless:true,channel:'chrome',args:[
  '--enable-gpu','--ignore-gpu-blocklist','--disable-webgl'
]})
async function check(disabled){
  const page=await browser.newPage({viewport:{width:1140,height:732},reducedMotion:'reduce'})
  page.setDefaultTimeout(110000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
  page.on('console',m=>{
    if(['error','warning'].includes(m.type()))console.warn(m.text().slice(0,254))
  })
  await page.addInitScript(disabled=>{
    if(disabled)Object.defineProperty(navigator,'gpu',{value:undefined})
    const requested=window.requested=[]
    for(const type of [HTMLCanvasElement,globalThis.OffscreenCanvas].filter(Boolean)){
      const get=type.prototype.getContext
      type.prototype.getContext=function(name,...options){
        if(/^(?:experimental-)?web(?:gl2?|gpu)$/i.test(name))requested.push(name)
        if(/webgl/i.test(name))throw Error('Unexpected WebGL context')
        return get.call(this,name,...options)
      }
    }
  },disabled)
  try{
    await page.goto(url.href,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.pilot||document.querySelector('#reload')?.hidden===false)
    if(disabled){
      const state=await page.evaluate(()=>[document.getElementById('status').textContent,requested,!!window.view])
      assert.match(state[0],/needs WebGPU/)
      assert.deepEqual(state.slice(1),[[],false])
      console.log(state[0])
      return
    }
    if(!await page.evaluate(()=>!!window.pilot))throw Error(await page.locator('#status').innerText())
    await page.waitForFunction(()=>view.info.sample>=view.samples)
    await page.setViewportSize({width:966,height:675})
    await page.waitForFunction(()=>view.info.sample>=view.samples&&Math.abs(view.camera.aspect-966/675)<.001)
    const info=await page.evaluate(async()=>{
      const {stats,hdr}=view.gpu
      const x=64,y=32,pixels=hdr?new Uint16Array(x*y*4):new Uint8Array(x*y*4)
      await view.gpu.read(null,330,250,x,y,pixels)
      return {stats,requested,colours:new Set(pixels).size,triangles:view.info.triangles}
    })
    console.log(info)
    assert.deepEqual(info.requested,['webgpu'])
    assert(info.stats.active&&info.stats.frames>1&&info.stats.draws>0)
    assert.deepEqual(info.stats.errors,[])
    assert.deepEqual(info.stats.unknown,[])
    assert.equal(info.stats.missed,0)
    assert.deepEqual(errors,[])
    assert(info.colours>5&&info.triangles>1000)
  }finally{await page.close()}
}
try{await check(true);await check(false)}finally{await browser.close()}
