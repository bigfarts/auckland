// node test/radiance-gpu-browser.mjs [--quality=0|1|2 | --all]
// Serve only the measured voxels, expected bytes and kernel to a dedicated
// worker. There is no running application or external server dependency.
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {fixture,sources} from './radiance-fixture.mjs'

async function probe({data:{options,sources}}){
  let backend
  try{
    const {openLightGPU}=await import('./radiance-webgpu.js')
    const get=async(path,ArrayType)=>new ArrayType(await (await fetch(path)).arrayBuffer())
    const [near,far,angles]=await Promise.all([get('near',Uint32Array),get('far',Uint32Array),get('angles',Float32Array)])
    const begin=performance.now()
    backend=await openLightGPU(navigator.gpu,options,angles)
    const setup=performance.now()-begin
    const frames=[]
    for(const [i,source] of sources.entries()){
      const rays=await get('angles'+i,Float32Array)
      const reference=await get('reference'+i,Uint8Array)
      const start=performance.now()
      const actual=await backend.solve(near,far,rays,source,i!==0)
      const ms=performance.now()-start
      if(actual.length!==reference.length)throw Error('Atlas size mismatch')
      let max=0,different=0,worst=0
      for(let j=0;j<reference.length;j++){
        const delta=Math.abs(actual[j]-reference[j])
        if(delta)different++
        if(delta>max){max=delta;worst=j}
      }
      if(max>1||different>reference.length*.005){
        throw Error('Mismatch at byte '+worst+' got '+actual[worst]+' expected '+reference[worst]+' different '+different)
      }
      frames.push({ms,max,different,bytes:reference.length})
    }
    self.postMessage({setup,bytes:backend.bytes,frames})
  }catch(e){self.postMessage({error:String(e.stack||e)})}
  finally{backend?.close()}
}

const choice=process.argv.find(a=>a.startsWith('--quality='))
const qualities=process.argv.includes('--all')?[0,1,2]:[choice?Number(choice.split('=')[1]):1]
const routes=new Map()
routes.set('/',['text/html','<!doctype html><title>Radiance parity</title>'])
routes.set('/probe.js',['application/javascript','self.onmessage='+probe.toString()])
for(const f of ['radiance-webgpu.js','radiance-wgsl.js']){
  routes.set('/'+f,['application/javascript',readFileSync(new URL('../src/auckland/'+f,import.meta.url))])
}
const add=(path,v)=>routes.set('/'+path,['application/octet-stream',Buffer.from(v.buffer,v.byteOffset,v.byteLength)])
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
try{
  const context=await browser.newContext()
  await context.route('**/*',async route=>{
    const file=routes.get(new URL(route.request().url()).pathname)
    if(!file)return route.abort()
    await route.fulfill({contentType:file[0],body:file[1]})
  })
  const page=await context.newPage()
  await page.goto('http://127.0.0.1:51803/')
  for(const quality of qualities){
    const {options,voxels,angles,frame}=fixture(quality)
    add('near',voxels[0]);add('far',voxels[1]);add('angles',angles)
    const wasm=sources.map((source,i)=>{
      const {oriented,pixels,ms}=frame(source)
      add('angles'+i,oriented)
      add('reference'+i,pixels)
      return ms
    })
    const answer=await page.evaluate(input=>new Promise((resolve,reject)=>{
      const worker=new Worker('/probe.js',{type:'module'})
      const timer=setTimeout(()=>{worker.terminate();reject(Error('WebGPU test timed out'))},45000)
      worker.onmessage=({data})=>{clearTimeout(timer);worker.terminate();resolve(data)}
      worker.onerror=e=>{clearTimeout(timer);worker.terminate();reject(Error(e.message))}
      worker.postMessage(input)
    }),{options,sources})
    if(answer.error)throw Error(answer.error)
    console.log('Quality',quality,'allocation MiB',Math.round(answer.bytes/1048576),'setup ms',Math.round(answer.setup))
    console.table(answer.frames.map(({ms,...result},i)=>
      ({wasm:wasm[i].toFixed(2),gpu:ms.toFixed(2),...result})))
  }
}finally{await browser.close()}
