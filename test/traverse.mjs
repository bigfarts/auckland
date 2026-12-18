import {chromium} from 'playwright-core'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const route=JSON.parse(await readFile(new URL('data/route.json',import.meta.url),'utf8'))
const args=new URLSearchParams(process.env.WALK_OPTIONS||'')
const base=process.env.URL||'http://127.0.0.1:5196/'
const output=process.env.RESULTS||'screens/route'
const pace=+(process.env.METRES_PER_FRAME||1.9)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--enable-webgl']})
try{
 const page=await browser.newPage({viewport:{width:1350,height:900},reducedMotion:'reduce'})
 const errors=[]
 let pages=0
 page.on('console',m=>{if(m.type()!=='debug')console.log(m.text().slice(0,350));if(m.type()==='error')errors.push(m.text().slice(0,350))})
 page.on('pageerror',m=>{console.error(m);errors.push(String(m))})
 page.on('framenavigated',()=>pages++)
 await mkdir(output,{recursive:true})
 const where=new URL(base)
 args.set('debug','')
 where.search=args.toString()
 await page.goto(where.href)
 await page.waitForFunction(()=>window.region||document.querySelector('#status')?.textContent.includes('Unable'),null,{timeout:110000})
 assert(await page.evaluate(()=>!!window.region),'Map failed to start')
 const t0=Date.now()
 let last=0
 await page.exposeFunction('checkpoint',async(distance,point)=>{
   const d=Math.round(distance)
   if(d-last>390||!last||point.stuck){
     console.log(d,'m',point.name,point.jobs,'jobs',point.tiles,'sheets',Math.round((Date.now()-t0)*.001),'s',point.stuck?'blocked':'')
     last=d
   }
   if(output)await page.screenshot({path:output+'/'+String(d).padStart(4,'0')+'.jpg',quality:94})
 })
 const report=await page.evaluate(async({route,pace})=>{
   const frame=()=>new Promise(requestAnimationFrame)
   const {position:p}=view.camera
   const source=region,original=view.scene
   let total=0,count=0,maxGap=0,maxStep=0,last=performance.now(),lastY=region.floor(p.x,p.z)
   let checkpoint=1,bridges=0,maxTiles=0,maxBlocks=0,navigation=0
   const jumps=[],missing=[],streets=[],track=[]
   const stamps=[2,40,52,65,84,102,128,157,200,280,395,550,710,835,920,980,1040,1110,1170,1300,1490,1660,1810,1880,1960,2100,2350,2550,2770,2990,3220,3370,3520,3600]
   function spot(stuck=false){
     return {name:document.querySelector('#street').textContent,jobs:region.stats.jobs,tiles:region.archive.tiles.size,stuck}
   }
   // The same axis-by-axis solver and ground classifier that handles WASD.
   // Increase the distance per displayed frame, retaining 65 mm substeps.
   for(let i=0;i<route.length;i++){
     const [x,z]=region.toLocal(...route[i])
     let n=Math.ceil(Math.hypot(x-p.x,z-p.z)/pace)
     while(n>0){
       const dx=(x-p.x)/n,dz=(z-p.z)/n
       const q=pilot.advance(dx,dz,Math.atan2(-dx,-dz),0)
       total+=q.d
       const [u,v]=region.toRegion(p.x,p.z)
       const delta=Math.abs(q.y-lastY)
       if(delta>.35+Math.hypot(dx,dz)*.225)jumps.push([+total.toFixed(1),+delta.toFixed(2),+u.toFixed(2),+v.toFixed(2)])
       lastY=q.y
       maxStep=Math.max(maxStep,delta)
       const status=spot()
       if(streets.at(-1)!==status.name)streets.push(status.name)
       const under=region.world.terrain(u,v)
       if(q.y+55.54>under+2)bridges++
       if(source!==region||original!==view.scene||document.querySelector('#loading:not(.ready)'))navigation++
       if(!region.groups.has('ground'+Math.floor(u/120)+'_'+Math.floor(v/120)))missing.push(total)
       if(region.failure)throw Error(region.failure)
       if(!Number.isFinite(q.y))throw Error('Nonfinite altitude')
       await frame()
       const time=performance.now()
       count++
       if(time-last>330)console.log('slow',Math.round(total)+'m',Math.round(time-last)+'ms')
       maxGap=Math.max(maxGap,time-last)
       last=time
       maxTiles=Math.max(maxTiles,status.tiles)
       maxBlocks=Math.max(maxBlocks,region.groups.size)
       track.push([total,u,v,q.y+55.54,under,region.stats.jobs])
       if((n===1&&Math.hypot(p.x-x,p.z-z)>.1)||q.d<.0001){
         await window.checkpoint(total,spot(true))
         return {ok:false,total,stoppedAt:[u,v],aim:[x,z],i,alt:q.y+55.54,ground:under,streets,jumps,missing,track}
       }
       if(total>=stamps[0]){
         stamps.shift()
         await window.checkpoint(total,status)
         last=performance.now()
       }
       n--
     }
   }
   await window.checkpoint(total,spot())
   return {ok:true,total,frames:count,maxGap,maxStep,jumps,missing:maxTiles?missing.length:-1,streets,navigation,bridges,maxTiles,maxBlocks,stats:region.stats,track}
 },{route,pace})
 const {track,...summary}=report
 await writeFile(output+'/path.json',JSON.stringify(report))
 console.log(JSON.stringify(summary))
 assert(report.ok)
 assert.equal(pages,1)
 assert.equal(report.navigation,0)
 assert(report.total>3600)
 assert.equal(report.missing,0)
 assert(!errors.length)
}finally{await browser.close()}
