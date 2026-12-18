import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
await mkdir('screens',{recursive:true})
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-webgl']})
try{
 const page=await browser.newPage({viewport:{width:+process.env.W||1440,height:+process.env.H||900},reducedMotion:process.env.MOTION?'no-preference':'reduce'})
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('console',m=>{
   if(!m.text().includes('vite')&&errors.length<3)console.log(m.text().slice(0,1900))
   if(m.type()==='error'||/Local lighting unavailable|Multiple instances/.test(m.text()))errors.push(m.text().slice(0,250))
 })
 const start=Date.now()
 await page.goto('http://127.0.0.1:5196/?debug&'+(process.env.OPT||'q=1'))
 await page.waitForFunction(()=>window.view,{},{timeout:60000})
 console.log('ready',Date.now()-start,await page.evaluate(()=>{const g=view.renderer.getContext();return [g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),view.info]}))
 if(process.env.CLEAN){
   await page.keyboard.press('i')
   await page.addStyleTag({content:'#hud,#notice{display:none !important}'})
 }
 const targets={main:[-28.952,-.341,-1.568,-.005],up:[-14,1,-1.6,.8],side:[-17,2,-.7,.12],trees:[2,2,-1.64,.2],paget:[1,-16,-.07,.02],garden:[3,-61,-1.49,.08],look:[4,-26,-1.44,.055],hill:[20,-8,1.6,.03],far:[121,1,-1.55,.02]}
 for(const id of process.argv.slice(2)){
  const pose=targets[id]||((id.includes(','))?id.split(',').map(Number):null)
  if(id.length===1)await page.keyboard.press(id)
  if(pose)await page.evaluate(pose=>go(...pose),pose)
  await page.evaluate(async()=>{
    await new Promise(requestAnimationFrame)
  })
  await page.waitForTimeout(+process.env.PAUSE||200)
  await page.waitForFunction(()=>view.info.sample>=view.samples,null,{timeout:25000})
  await page.screenshot({path:'screens/'+id+'.jpg',quality:96})
  console.log(id,Date.now()-start,await page.evaluate(()=>[view.info,view.meter?.diagnostics()]))
 }
 if(errors.length)throw Error(errors.slice(0,2).join('\\n'))
}finally{await browser.close()}
