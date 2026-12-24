// node test/memorial-places.mjs [--browser] [--touch]
// Test the packaged skyline itself. Building geometry in isolation can
// miss an old residential swatch or a separate owner in another block.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {memorialPlaces} from '../src/auckland/memorial-places.js'
import {shaftSite,shaftRadius} from '../src/auckland/maungakiekie-plan.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {blockedCourt} from '../src/auckland/architecture-signature.js'
import {publicBlocked} from '../src/auckland/architecture-public-walk.js'
import {district} from './district.mjs'

const read=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {world,area}=district()
for(const {name,x,z,standing:[a,b],pose:[yaw]} of memorialPlaces){
  area(a,b,385)
  assert.ok(!blockedCourt(a,b)&&!publicBlocked(a,b,.25)&&!world.blocked(a,b,.25),name)
  const target=Math.atan2(a-x,b-z)
  assert(Math.cos(target-yaw)>.976,name)
}
const {city}=outlook(read('skyline'),true)
const {position:p,owner,index}=city
let apex=0,shaft=0,cenotaph=0
for(const k of new Set(index)){
  const x=p[3*k],y=p[3*k+1],z=p[3*k+2]
  if(owner[2*k]===47&&owner[2*k+1]===81){
    const {x:u,z:v,top,yaw}=shaftSite
    const h=y-top
    if(h>30.79){
      assert(Math.abs(h-30.8)<.001&&Math.hypot(u-x,v-z)<.001)
      apex++
    }else if(h>6.683&&h<27.53){
      const c=Math.cos(yaw),s=Math.sin(yaw)
      const r=Math.max(Math.abs(c*(x-u)-s*(z-v)),Math.abs(c*(z-v)+s*(x-u)))
      assert(Math.abs(r-shaftRadius(h))<.0015,[x,y,z,r])
      shaft++
    }
  }
  if(owner[2*k]===41&&owner[2*k+1]===6&&Math.abs(y-84.576)<.001){
    assert(Math.hypot(x-2479.61,z-399.294)<1.8)
    cenotaph++
  }
}
assert(apex>=4&&shaft>=8&&cenotaph>=4)
console.log('Registered memorial silhouettes and approaches',{apex,shaft,cenotaph})

if(process.argv.includes('--browser')){
  const {chromium}=await import('playwright-core')
  const mobile=process.argv.includes('--touch')
  const url=new URL(process.env.URL||'http://127.0.0.1:5196/')
  url.search='?debug&traffic=still&date=2027-03-08&hour=11:52&q=1'
  const browser=await chromium.launch({channel:'chrome',headless:true,
    args:['--enable-gpu','--ignore-gpu-blocklist','--disable-webgl']})
  try{
    const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',
      viewport:mobile?{width:390,height:844}:{width:1420,height:870}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(65000)
    await page.goto(url.href)
    await page.waitForSelector('#loading',{state:'detached'})
    const searches=['One Tree Hill','Cenotaph','Savage Memorial','Quay Street Beacon',
      'Howick War Memorial','Manurewa War Memorial','Clevedon Monument','Drury Memorial','Waiuku War Memorial','Three Lamps',
      'Waikumete Cenotaph','Warkworth War Memorial','Wellsford Memorial Gates','Port Albert Monument','Northcote Memorial Pavilion']
    assert.equal(searches.length,memorialPlaces.length)
    for(const [i,term] of searches.entries()){
      const p=memorialPlaces[i]
      await page.locator('#openMini').click()
      await page.locator('#address').fill(term)
      await page.waitForFunction(text=>document.querySelector('#results b')?.textContent===text&&
        document.getElementById('mapChoice').textContent===text,p.name)
      await page.waitForTimeout(250)
      const save=async part=>{
        if(process.env.OUT)await page.screenshot({path:process.env.OUT+'/'+part+i+'.jpg',quality:94})
      }
      await save('chart')
      const c=page.locator('#aucklandMap')
      const position=await c.evaluate(c=>({x:c.clientWidth/2,y:c.clientHeight/2}))
      if(mobile)await c.tap({position})
      else await c.click({position})
      assert.equal(await page.locator('#mapChoice').innerText(),p.name)
      await page.locator('#walkHere').click()
      await page.waitForSelector('#atlas',{state:'hidden'})
      await page.waitForFunction(s=>document.querySelector('#street').textContent===s&&
        view.info.sample>=view.samples,p.name)
      await save('approach')
      console.log('Visited',p.name)
    }
    assert.deepEqual(errors,[])
    assert.deepEqual(await page.evaluate(()=>view.gpu.stats.errors),[])
  }finally{await browser.close()}
}
