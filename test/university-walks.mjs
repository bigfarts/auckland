// Check the actual streamed pavement and obstacle sets. Compare both
// directions because a crossing can have two simultaneous floor levels.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {home} from '../src/auckland/archive.js'
import {campusRoutes} from './university-routes.mjs'

const url=new URL(process.env.URL||'http://127.0.0.1:5196/')
url.search='?debug&at=0&date=2026-12-18&hour=13:22&q='+(process.env.QUALITY||0)+
  '&traffic=0&trains=still&probes=0&marina=0&weather=clear&here=1777,-449,-1,.04'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width:946,height:620},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(/GL_INVALID|Shader Error|Missing .+aterial/i.test(e.text()))errors.push(e.text().slice(0,320))})
  page.setDefaultTimeout(100000)
  await page.goto(url.href)
  await page.waitForFunction(()=>window.region&&window.pilot&&!document.querySelector('#loading'))
  const routes=Object.entries(campusRoutes)
  let count=0,samples=0,peak=0
  // Keep each test walk close to the observer so pavement, trees and
  // furniture all come from the near-distance district meshes.
  for(const [x,z] of [[1857,-634],[1795,-387],[1747,-454],[1708,-584],[1922,-394]]){
    const group=routes.filter(([,path])=>path.every(([u,v])=>Math.hypot(x-u,z-v)<164))
    if(!group.length)continue
    for(const item of group)routes.splice(routes.indexOf(item),1)
    await page.evaluate(async pose=>{await pilot.visit({pose})},[x,z,.44,-.18])
    await page.waitForFunction(()=>!region.queue.length&&!region.pending.size&&!region.ready.length)
    const results=await page.evaluate(({group,alt})=>{
      const eye=view.camera.position,saved=eye.clone(),rows=[]
      try{
        for(const [name,path] of group){
          let height=path[0][2]-alt,step=0,n=0,issue
          for(const route of [path,[...path].reverse()]){
            const [a,b]=region.toLocal(...route[0])
            eye.set(a,height+1.67,b)
            for(let i=1;i<route.length;i++){
              const [u,v]=route[i-1],[x,z]=route[i]
              const pieces=Math.ceil(Math.hypot(u-x,v-z)*8)
              for(let k=i===1?0:1;k<=pieces;k++){
                const X=u+(x-u)*k/pieces,Z=v+(z-v)*k/pieces
                const [a,c]=region.toLocal(X,Z)
                const h=region.floor(a,c,height)
                step=Math.max(step,Math.abs(h-height))
                const blocked=region.blocked(a,c,height)
                if(blocked||!Number.isFinite(h)||step>.224)issue??={name,X,Z,y:h+alt,step,blocked}
                height=h
                eye.set(a,height+1.67,c)
                n++
              }
            }
          }
          rows.push({name,n,step,issue})
        }
      }finally{eye.copy(saved)}
      return rows
    },{group,alt:home.alt})
    for(const r of results){
      if(r.issue)errors.push(r.issue)
      peak=Math.max(peak,r.step)
      samples+=r.n
      count++
    }
  }
  assert.deepEqual(routes.map(v=>v[0]),[],'unloaded routes')
  assert.deepEqual(errors,[])
  console.log('City Campus',count,'live routes',samples,'positions',peak.toFixed(3),'m max step')
}finally{
  await browser.close()
}
