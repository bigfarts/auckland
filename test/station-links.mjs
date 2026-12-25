// URL=http://127.0.0.1:5196/ node test/station-links.mjs
// Exercise the actual camera, including restoring a shared walking
// link when two navigable levels project to the same street coordinate.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {home} from '../src/auckland/archive.js'
import {trainStations} from '../src/auckland/station-index.js'
import {stationFloor} from '../src/auckland/station-walk.js'

const root=process.env.URL||'http://127.0.0.1:5196/'
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:['--enable-gpu','--disable-webgl','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width:1120,height:702},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const pose=[1147.919352,-672.44045,1.3625,.2973]
  const url=new URL(root)
  url.search='?debug&q=0&traffic=still&native=0&here='+pose.join(',')
  const observe=async()=>{
    await page.waitForFunction(()=>window.pilot&&window.view&&view.info.sample>=view.samples,null,{timeout:120000})
    return page.evaluate(alt=>{
      const {x,y,z}=view.camera.position
      const href=pilot.currentURL().href
      return {level:y+alt-1.67,street:region.label(x,z),flight:pilot.travel.flying,
        url:href,deck:new URL(href).searchParams.get('deck')}
    },home.alt)
  }
  async function open(href){
    await page.goto(href)
    return observe()
  }
  const base=await open(url.href)
  assert(Math.abs(base.level-25.611)<.16)
  assert.equal(base.deck,null)
  const lower=stationFloor(...pose.slice(0,2))
  await page.evaluate(opts=>pilot.visit(opts),{pose,deck:lower})
  const saved=await observe()
  assert.equal(+saved.deck,lower)
  const restored=await open(saved.url)
  assert(Math.abs(restored.level-lower)<.002)
  assert.equal(restored.flight,false)
  assert.match(restored.street,/Te Waihorotiu/)
  const p=trainStations.find(p=>p.name==='Te Waihorotiu Station')
  await page.evaluate(p=>pilot.visit({pose:[p.x,p.z,...p.pose]}),p)
  const platform=await observe()
  assert.match(platform.street,/Platform/)
  assert(Math.abs(platform.level-stationFloor(p.x,p.z))<.003)
  assert.equal(platform.deck,null)
  // Unrecognised numbers cannot put the walker at an arbitrary altitude.
  await page.evaluate(opts=>pilot.visit(opts),{pose,deck:-99})
  const back=await observe()
  assert.equal(back.deck,null)
  assert(Math.abs(back.level-base.level)<.003)
  await page.evaluate(opts=>pilot.visit(opts),{pose:[...pose,32.14,49],deck:lower})
  const flight=await observe()
  assert.equal(flight.flight,true)
  assert.equal(flight.deck,null)
  assert(Math.abs(flight.level+1.67-32.14)<.002)
  assert.deepEqual(errors,[])
  console.log({street:base.level,lower:restored.level,platform:platform.street,altitude:flight.level+1.67})
}finally{
  await browser.close()
}
