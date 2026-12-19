// DIAGONAL=1 also exercises the extra pitch margin on the follow-up build.
// URL=http://127.0.0.1:5196/ Q=1 node test/sky-turn-view.mjs
// Compare a scissored band to a fresh, unscissored integration on the
// actual WebGPU device. Keep time, sunlight, wind and the eye fixed.
import assert from 'node:assert/strict'
import {installManualFrames} from './webgpu-frames.mjs'

if(process.env.URL){
  const {chromium}=await import('playwright-core')
  const url=new URL(process.env.URL),errors=[]
  for(const [k,v] of Object.entries({debug:'',probes:'0',traffic:'0',q:process.env.Q||'1',wind:'0',
    weather:'broken',date:'2027-01-20',hour:'13:18',here:'-174.77,2992.41,1.38,0'}))url.searchParams.set(k,v)
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
  try{
    const page=await browser.newPage({viewport:{width:1080,height:675},reducedMotion:'reduce'})
    page.setDefaultTimeout(120000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||/GPUValidationError/.test(m.text()))errors.push(m.text().slice(0,600))})
    await page.addInitScript(installManualFrames)
    await page.goto(url.href,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.view?.sky?.ready||document.getElementById('reload')?.hidden===false)
    const stats=await page.evaluate(diagonal=>manualFrames(async()=>{
      const {renderer,camera,sky,scene,gpu,info}=view
      const fields=scene.children.find(mesh=>mesh.renderOrder===100).material.uniforms
      if(!fields.turnAngles)throw Error('This build has no turning sky window')
      const original=camera.rotation.clone(),draw=renderer.render
      const target=renderer.getRenderTarget(),clear=renderer.autoClear
      const BufferType=info.hdr?Uint16Array:Uint8Array
      const channel=v=>{
        if(!info.hdr)return v/255
        const e=(v>>10)&31,m=v&1023
        if(e===31)throw Error('Nonfinite sky texel')
        return (v>>15?-1:1)*(e?(1+m/1024)*2**(e-15):m/16777216)
      }
      let copy,quad,lens,rects,preserved=0,changed=0,fresh=0,wraps=0,seams=0
      const differences=[],border=[]
      const rows=rt=>Promise.all([.13,.47,.83].map(async y=>{
        const data=new BufferType(rt.width*8)
        await gpu.read(rt,0,Math.floor(rt.height*y),rt.width,2,data)
        return data
      }))
      try{
        camera.rotation.set(0,1.38,0,'YXZ')
        sky.update(true)
        const rt=fields.skyFocus.value.renderTarget
        // A second target with the identical ray integration and pixel
        // pattern is the reference. Never read back the canvas surface.
        copy=rt.clone()
        copy.texture.name='Unscissored cloud reference'
        renderer.render=function(mesh,cam,...args){
          if(this.getRenderTarget()===rt){
            quad=mesh
            lens=cam
            if(rt.scissorTest){
              if(renderer.autoClear)throw Error('Scissored pass would clear the ring')
              rects.push([rt.scissor.x,rt.scissor.x+rt.scissor.z])
            }
          }
          return draw.call(this,mesh,cam,...args)
        }
        camera.rotation.y+=.115
        sky.update()
        if(!quad||!(fields.turnAngles.value.z>0))throw Error('Angular window was not initialized')
        let before=await rows(rt)
        // Reverse direction across both the texture wrap and the ±π meridian.
        for(const step of [.172,-.293,.197,.241,-.107,-.321]){
          rects=[]
          camera.rotation.y+=step
          if(diagonal)camera.rotation.x=camera.rotation.x===0?.018:0
          sky.update()
          if(!rects.length||rt.scissorTest||renderer.autoClear!==clear||renderer.getRenderTarget()!==target)
            throw Error('Missing strip or incomplete renderer state restoration')
          if(rects.length===2)wraps++
          const after=await rows(rt)
          const gate=quad.material.uniforms.detailedView
          gate.value=true
          try{
            renderer.setRenderTarget(copy)
            renderer.render(quad,lens)
          }finally{
            gate.value=false
            renderer.setRenderTarget(target)
          }
          const expected=await rows(copy)
          for(let y=0;y<after.length;y++)for(let i=0;i<after[y].length;i++){
            const x=(i>>2)%rt.width,value=after[y][i],old=before[y][i]
            const diff=Math.abs(channel(value)-channel(expected[y][i]))/(1+Math.abs(channel(expected[y][i])))
            differences.push(diff)
            if(x<3||x>=rt.width-3||rects.some(([a,b])=>Math.min(Math.abs(a-x),Math.abs(b-x))<3)){
              border.push(diff)
              seams++
            }
            if(rects.some(([a,b])=>a<=x&&x<b)){
              fresh++
              if(value!==old)changed++
            }else{
              if(value!==old)throw Error('Retained sky column was overwritten at x='+x)
              preserved++
            }
          }
          before=after
        }
        const q=(a,f)=>a.sort((x,y)=>x-y)[Math.floor(f*(a.length-1))]
        return {size:[rt.width,rt.height],hdr:info.hdr,wraps,preserved,changed,fresh,seams,
          p999:q(differences,.999),seamP999:q(border,.999),gpuErrors:gpu.stats.errors,missed:gpu.stats.missed}
      }finally{
        renderer.render=draw
        copy?.dispose()
        camera.rotation.copy(original)
        sky.update(true)
      }
    }),!!process.env.DIAGONAL)
    console.log('Rolling cloud window',stats)
    assert.ok(stats.wraps>=2)
    assert.ok(stats.preserved>stats.fresh&&stats.changed>stats.fresh*.05)
    assert.ok(stats.p999<.0041&&stats.seamP999<.0041)
    assert.deepEqual(stats.gpuErrors,[])
    assert.equal(stats.missed,0)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
