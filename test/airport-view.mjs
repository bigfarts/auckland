import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {home} from '../src/auckland/archive.js'
import {airportPoint,intBays,domBays,localAirport} from '../src/auckland/airport-plan.js'
import {transferRoute,bridgeU,hubCrossings,crossingU} from '../src/auckland/airport-access.js'
const q=Number(process.env.Q??0)
const host=process.env.URL||pathToFileURL(resolve('Auckland.html')).href
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[],report=[]
const round=(a,b)=>[+a.toFixed(2),+b.toFixed(2)]
// Follow the same eye, prior floor and local coordinates that are
// passed to the regional collision layer by the first-person camera.
async function route(page,name,line){
  const points=[]
  for(let i=1;i<line.length;i++){
    const [u,v]=line[i-1],[x,z]=line[i]
    const n=Math.ceil(Math.hypot(x-u,z-v)*5.7)
    for(let k=i===1?0:1;k<=n;k++)points.push(airportPoint(u+(x-u)*k/n,v+(z-v)*k/n))
  }
  let peak=0,t=0
  const issues=[]
  while(t<points.length-1){
    const batch=points.slice(t,t+491)
    const [x,z]=batch[Math.floor(batch.length/2)]
    const pose=[x,z,-2.8,.014]
    const prior=t
    t+=batch.length-1
    await page.evaluate(async pose=>{await pilot.visit({pose})},pose)
    await page.waitForFunction(()=>!region.queue.length&&!region.pending.size&&!region.ready.length,
      null,{timeout:60000})
    const {blocked,rise,gpuErrors,gloss}=await page.evaluate(points=>{
      const eye=view.camera.position
      const saved=eye.clone()
      const [x,z]=region.toLocal(...points[0])
      let floor=region.floor(x,z),rise=0,last=-1
      const blocked=[]
      eye.set(x,floor+1.67,z)
      try{
        for(let i=1;i<points.length;i++){
          const [u,v]=points[i]
          const [a,b]=region.toLocal(u,v)
          const h=region.floor(a,b,floor)
          if(region.blocked(a,b,floor)||Math.abs(h-floor)>.25){
            if(i-last>1){
              const cell=region.obstacles.get(Math.floor(u/12)*65536+Math.floor(v/12))||[]
              const hit=cell.find(o=>Math.abs((u-o.x)*o.c-(v-o.z)*o.s)<o.w+.202&&
                Math.abs((u-o.x)*o.s+(v-o.z)*o.c)<o.d+.202)
              blocked.push({i,h,diff:h-floor,hit})
            }
            last=i
          }
          rise=Math.max(rise,Math.abs(h-floor))
          floor=h
          eye.set(a,h+1.67,b)
        }
      }finally{eye.copy(saved)}
      view.draw()
      return {blocked,rise,gpuErrors:view.gpu.stats.active?view.gpu.stats.errors.length+view.gpu.stats.missed:-1,gloss:view.uniforms.stationGloss.value}
    },batch)
    assert.equal(gpuErrors,0)
    peak=Math.max(peak,rise)
    if(name.includes('hall'))assert.equal(gloss,true)
    for(const {i,h,diff,hit}of blocked){
      const p=batch[i]
      const location=hit&&[...round(...localAirport(hit.x,hit.z)),...round(hit.w,hit.d)]
      issues.push([prior+i,round(...localAirport(...p)),...round(h+home.alt,diff),location])
    }
  }
  report.push({name,length:points.length,peak:+peak.toFixed(3),count:issues.length,issues:issues.slice(0,14)})
  console.log(JSON.stringify(report.at(-1)))
}
function hall(bays){
  return bays.flatMap(b=>{
    const path=[b.at(.46,5.76)]
    const middle=b.length*.5
    if(b.door)for(const h of [5.76,-6.3,5.76])path.push(b.at(middle,h))
    path.push(b.at(b.length-.46,5.76))
    return path
  })
}
try{
  const page=await browser.newPage({viewport:{width:928,height:584},reducedMotion:'reduce'})
  page.on('pageerror',e=>errors.push(e.stack||e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,483))})
  const start=[...airportPoint(-60.1,61.1),2.947,.122]
  await page.goto(host+'?debug&q='+q+'&traffic=0&trains=still&probes=0&weather=original&here='+start.join(','))
  await page.waitForFunction(()=>window.pilot&&window.region&&!document.querySelector('#loading'),
    null,{timeout:120000})
  await route(page,'International arrival',[[-60.1,61.1],intBays[5].at(intBays[5].length*.5,4.8)])
  await route(page,'International hall',hall(intBays))
  for(const site of hubCrossings)
    await route(page,'Hub crossing',[[crossingU(site,19.207),19.207],[site.u,site.v]])
  await route(page,'Green line',transferRoute)
  await route(page,'Bridge',[[bridgeU,389],[bridgeU,437]])
  await route(page,'Domestic hall',hall(domBays))
  await route(page,'Domestic arrival',[[554.84098,433.0571],domBays[11].at(10,4.8)])
  assert.deepEqual(errors,[])
  assert(report.every(r=>r.count===0))
}finally{await browser.close()}
