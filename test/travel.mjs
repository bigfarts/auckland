import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const host=process.env.URL||pathToFileURL(resolve('Auckland.html')).href
const id=process.env.TRIAL||'travel'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
const errors=[]
page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
page.on('console',e=>{if(e.type()==='error'){console.error(e.text().slice(0,192));errors.push(e.text().slice(0,350))}})
const at=()=>page.evaluate(()=>{
 const {x,y,z}=view.camera.position,[X,Z]=region.toRegion(x,z)
 return {x:X,y,z:Z,speed:pilot.travel.speed,air:pilot.travel.flying,land:region.floor(x,z),rate:region.travel}
})
const key=k=>page.keyboard.press(k)
const snap=tag=>page.screenshot({path:'screens/'+id+tag+'.jpg',quality:95})
const wait=async()=>page.waitForFunction(()=>window.region&&view.info.sample>=view.samples,null,{timeout:98000})
try{
 await page.goto(host+'?debug&q='+(process.env.Q||1)+'&here=-174.77,2992.41,2.866,0&traffic=0'+(process.env.OPTS||''))
 await wait()
 const from=await at()
 await page.keyboard.down('Shift')
 await page.keyboard.down('w')
 await page.waitForTimeout(1620)
 const fast=await at()
 await snap('rapid')
 await page.keyboard.up('Shift')
 await page.keyboard.up('w')
 console.log('sprint',from,fast)
 assert(fast.z>from.z+21&&fast.speed===25)
 await page.waitForTimeout(310)
 assert.equal((await at()).speed,1.79)
 await key('r')
 assert.equal((await at()).speed,25)
 await key('Equal')
 assert.equal((await at()).speed,50)
 await key('Minus')
 assert.equal((await at()).speed,25)
 await key('r')
 assert.equal((await at()).speed,1.79)
 await page.mouse.move(660,258)
 await page.mouse.wheel(0,-105)
 await page.waitForTimeout(175)
 assert.equal((await at()).speed,4.84)
 await key('0')
 assert.equal((await at()).speed,1.79)
 await key('v')
 const fly=await at()
 assert(fly.air&&fly.y>fast.y+29)
 await key('Equal')
 await key('Equal')
 assert.equal((await at()).speed,100)
 await page.keyboard.down('e')
 await page.waitForTimeout(700)
 await page.keyboard.up('e')
 assert((await at()).y>fly.y+13)
 await page.keyboard.down('w')
 const duration=Number(process.env.FLY||14200)
 const results=await page.evaluate(async duration=>{
   const a=performance.now(),dt=[]
   let t=a,peak=0,missing=0,behind=0,hole=0,mesh=0,max=0
   while(t-a<duration){
     const n=await new Promise(requestAnimationFrame)
     dt.push(n-t);t=n
     const {x,y,z}=view.camera.position,[X,Z]=region.toRegion(x,z)
     if(!region.world.at(X,Z))missing++
     peak=Math.max(peak,region.queue.length+region.pending.size+region.ready.length)
     if(!region.groups.has('ground'+Math.floor(X/120)+'_'+Math.floor(Z/120)))hole++
     for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){
       const piece=region.groups.get('block'+(Math.floor(X/60)+a)+'_'+(Math.floor(Z/60)+c))
       if(!piece)mesh++
       else if(piece.level>1)behind++
     }
     max=Math.max(max,region.groups.size)
   }
   dt.sort((a,b)=>a-b)
   return {ms:t-a,n:dt.length,median:dt[Math.floor(.5*dt.length)],p95:dt[Math.floor(.95*dt.length)],peak,missing,hole,behind,mesh,max}
 },duration)
 await page.keyboard.up('w')
 const last=await at()
 await snap('aloft')
 console.log('flight',last,results)
 await key('0')
 await page.waitForTimeout(1310)
 await snap('land')
 const end=await at()
 console.log('landing',end)
 assert(!end.air&&end.speed===1.79&&Math.abs(end.y-end.land-1.67)<.036)
 assert(Math.hypot(last.x-fast.x,last.z-fast.z)>duration*.061)
 assert(!results.missing&&!results.hole)
 // Reopen a low camera below the diagonal city ramp. A plan-only
 // teleport uses the upper street. The shared view, a short flight
 // and landing should all stay in the same tunnel.
 const saved=[600.7364,-289.6493,-2.5397,.052,32.1503,66]
 await page.evaluate(pose=>pilot.visit({pose}),saved)
 await wait()
 const under=await at()
 assert(under.air&&Math.abs(under.y+55.54-saved[4])<.04)
 assert(under.land-under.y>2.7)
 // The previous inter-suburb run left the flight speed at 100 m/s.
 // Travel a few metres within this span before landing.
 for(let i=0;i<3;i++)await key('Minus')
 assert.equal((await at()).speed,10)
 await page.keyboard.down('w')
 await page.waitForTimeout(510)
 await page.keyboard.up('w')
 await key('v')
 const lower=await at()
 console.log('Upper and lower levels',under,lower)
 assert(!lower.air&&Math.abs(lower.y-under.y)<.44&&lower.land-lower.y>2.7)
 await snap('gallery')
 await page.evaluate(pose=>pilot.visit({pose}),saved.slice(0,4))
 const upper=await at()
 assert(!upper.air&&Math.abs(upper.y-under.land-1.67)<.04)
 assert.deepEqual(errors,[])
 console.log('Fast travel and street landing passed.')
}finally{await browser.close()}
