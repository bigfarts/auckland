// Compile every active stage in Chrome, including passes a daytime
// walking test cannot reach. This runs without a server or network.
import {paintDirections} from './webgpu-paint.mjs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

const dir=mkdtempSync(join(tmpdir(),'auckland-shaders-'))
let browser
try{
  const audit=join(dir,'audit.json')
  const command=['scripts/auckland/wgsl/variants.mjs','--verify','--out',dir,'--audit',audit]
  const {stages}=JSON.parse(execFileSync(process.execPath,command))
  const recipes=JSON.parse(readFileSync(audit))
  const modules=JSON.parse(readFileSync(join(dir,'manifest.json'))).map(({filename},id)=>{
    const r=recipes.find(r=>r.vertex===id||r.fragment===id)
    return {label:filename+' '+r.name+' '+r.variant,code:readFileSync(join(dir,filename),'utf8')}
  })
  assert.equal(modules.length,stages)
  browser=await chromium.launch({headless:true,channel:'chrome',args:[
    '--enable-gpu','--ignore-gpu-blocklist','--disable-webgl'
  ]})
  const page=await browser.newPage()
  await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:'<!DOCTYPE html>'}))
  await page.goto('http://127.0.0.1/')
  await page.evaluate(async()=>{
    const adapter=await navigator.gpu.requestAdapter()
    if(!adapter)throw Error('No WebGPU adapter')
    window.device=await adapter.requestDevice()
    window.messages=[]
    device.addEventListener('uncapturederror',e=>messages.push(e.error.message))
    device.lost.then(info=>messages.push('Device lost: '+info.message))
  })
  for(let i=0;i<modules.length;i+=16){
    await page.evaluate(async batch=>{
      await Promise.all(batch.map(async module=>{
        const info=await device.createShaderModule(module).getCompilationInfo()
        for(const m of info.messages){
          if(m.type==='error')messages.push(module.label+' '+m.lineNum+':'+m.linePos+' '+m.message)
        }
      }))
    },modules.slice(i,i+16))
  }
  await paintDirections(page)
  const errors=await page.evaluate(()=>messages)
  assert.deepEqual(errors,[])
  console.log(stages+' WGSL modules compiled in Chrome with WebGL disabled')
}finally{
  await browser?.close()
  rmSync(dir,{recursive:true,force:true})
}
