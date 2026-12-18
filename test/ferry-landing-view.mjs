import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {home} from '../src/auckland/archive.js'
import {shorePoint} from '../src/auckland/ferry-slips.js'
import {landingPositions} from '../src/auckland/ferry-berths.js'
import {vehicleSites} from '../src/auckland/ferry-vehicle-sites.js'
import {wharfPaths} from './wharf-paths.mjs'

// Test from the same shore point as the live disembark button. Running
// without moving vessels isolates missing gangways, water gaps, barriers
// and old building collisions at the public-side exit.
const paths={}
for(const [id,list] of Object.entries(landingPositions)){
  for(const [slot,m]of list.entries()){
    const key=slot?`${id}.${slot}`:id
    assert.ok(wharfPaths[key],`Missing gate route ${key}`)
    const p=shorePoint(m)
    paths[key]=[[p.x,p.z],...wharfPaths[key]]
  }
}
for(const [id,m]of Object.entries(vehicleSites)){
  const p=shorePoint(m)
  const path={
    9793:[[24775.32,-4808.768],[24769.46,-4808.328]],
    9699:[[13037.269,2848.809],[13037.189,2854.325]],
    9719:[[522.328,-2042.837],[522.351,-2041.757],[522.599,-2023.097],
      [525.611,-2022.14],[530.683,-2019.631],[535.46,-2014.928],[538.22,-2012.535]]
  }[id]
  paths[id+'.drive']=[[p.x,p.z],...path]
}
const selected=process.env.GATES?.split(',')||Object.keys(paths)
const q=Number(process.env.Q??0)
const host=process.env.URL||pathToFileURL(resolve('Auckland.html')).href
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
const page=await browser.newPage({viewport:{width:910,height:590},reducedMotion:'reduce'})
const problem=message=>{if(errors.length<3)console.error(message);errors.push(message)}
page.on('pageerror',e=>problem(e.stack||e.message))
page.on('console',m=>{if(m.type()==='error')problem(m.text().slice(0,471))})

async function walk(name,path){
  const points=[]
  for(let i=1;i<path.length;i++){
    const [u,v]=path[i-1],[x,z]=path[i]
    const n=Math.max(1,Math.ceil(Math.hypot(x-u,z-v)*7))
    for(let j=i===1?0:1;j<=n;j++)points.push([u+(x-u)*j/n,v+(z-v)*j/n])
  }
  let high=0
  const issues=[]
  for(let j=0;j<points.length-1;j+=543){
    const batch=points.slice(j,j+544)
    const pose=[...batch[Math.floor(batch.length*.5)],-2.79,.046]
    await page.evaluate(async pose=>{await pilot.visit({pose});await region.marina.ready},pose)
    await page.waitForFunction(()=>!region.queue.length&&!region.pending.size&&!region.ready.length,null,{timeout:75000})
    const result=await page.evaluate(({list,datum})=>{
      const eye=view.camera.position,saved=eye.clone()
      const [x,z]=region.toLocal(...list[0])
      let y=region.floor(x,z),last=-2,max=0
      const issues=[],round=n=>+n.toFixed(3)
      eye.set(x,y+1.67,z)
      try{
        for(let i=0;i<list.length;i++){
          const [u,v]=list[i],[a,b]=region.toLocal(u,v)
          const h=region.floor(a,b,y),step=Math.abs(h-y)
          const blocked=region.blocked(a,b,y)
          if(blocked||step>.241||!(h+datum>0)){
            if(i-last>1)issues.push([round(u),round(v),round(h+datum),round(step),blocked])
            last=i
          }
          max=Math.max(step,max)
          eye.set(a,h+1.67,b)
          y=h
        }
      }finally{eye.copy(saved)}
      view.draw()
      return {issues,max,gpuErrors:view.gpu.stats.active?view.gpu.stats.errors.length+view.gpu.stats.missed:-1}
    },{list:batch,datum:home.alt})
    assert.equal(result.gpuErrors,0,`${name} WebGPU error`)
    high=Math.max(high,result.max)
    issues.push(...result.issues)
  }
  if(issues.length)errors.push({name,issues:issues.slice(0,8)})
  console.log(name,points.length,'samples',+high.toFixed(3),'m largest step',issues.length?'blocked':'clear')
  return points.length
}

try{
  const start=paths[selected[0]][0]
  await page.goto(host+'?debug&date=2026-12-18&q='+q+'&traffic=0&trains=still&probes=0&weather=original&ferries=0&here='+start.join(',')+',-1.65,.04')
  await page.waitForFunction(()=>window.pilot&&window.region&&!document.querySelector('#loading')||
    document.querySelector('#status')?.textContent.includes('Unable'),null,{timeout:115000})
  assert.ok(await page.evaluate(()=>!!window.pilot),JSON.stringify(errors.slice(0,4)))
  let count=0
  for(const id of selected)count+=await walk(id,paths[id])
  assert.deepEqual(errors,[])
  console.log(selected.length,'wharf walks verified at',count,'positions')
}finally{
  await page.close().catch(()=>{})
  await browser.close()
}
