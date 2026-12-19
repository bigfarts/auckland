// Run with the viewer and the local Rust server listening.
// Uses separate browser contexts, actual WebTransport datagrams and the WebGPU scene.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {invitation} from '../src/auckland/walk-session.js'
const host=process.env.URL||'http://127.0.0.1:5196/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
const issues=[]
async function newPlayer(width,height){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
  page.setDefaultTimeout(20000)
  page.on('pageerror',e=>issues.push(e.message))
  page.on('console',e=>{if(e.type()==='error')issues.push(e.text().slice(0,350))})
  await page.addInitScript(()=>{
    window.sockets=0
    window.transports=0
    const Native=window.WebTransport
    window.WebSocket=class{constructor(){sockets++;throw Error('WebSocket opened')}}
    window.WebTransport=class extends Native{constructor(...args){super(...args);transports++}}
    for(const type of [HTMLCanvasElement,globalThis.OffscreenCanvas].filter(Boolean)){
      const open=type.prototype.getContext
      type.prototype.getContext=function(name,...args){
        if(/webgl/i.test(name))throw Error('Unexpected '+name)
        return open.call(this,name,...args)
      }
    }
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.copied=text}})
  })
  return page
}
async function load(page,url){
  await page.goto(url,{timeout:90000})
  await page.waitForFunction(()=>window.pilot&&window.view?.info?.sample>1,null,{timeout:90000})
  assert.equal(await page.evaluate(()=>window.transports),0)
}
async function people(page,count){
  await page.waitForFunction(n=>{
    const badge=document.getElementById('partyBadge')
    return n?(!badge.hidden&&+badge.textContent===n):badge.hidden
  },count)
}
async function visible(page,who){
  await page.waitForFunction(name=>region.visitors?.some(p=>p.name===name&&p.avatar?.root.visible),who)
  await page.waitForSelector('#openMini > svg > g')
}
async function image(page,name){
  if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+name+'.jpg',quality:96})
}
try{
  const a=await newPlayer(1280,816),b=await newPlayer(1040,690)
  await load(a,host+'?debug&gpuDebug&recordShaders&q=1&here=-572.55659,3091.25071,2.86567,0&weather=broken&date=2027-02-11&hour=17:48&wind=0&trains=still&traffic=still')
  await a.keyboard.press('u')
  await a.waitForFunction(()=>document.getElementById('partyAddress').value.includes('/walk'))
  await a.fill('#partyName','Māia')
  await image(a,'walk-start')
  await a.click('#partyJoin')
  await people(a,1)
  await a.click('#partyCopy')
  const link=await a.evaluate(()=>window.copied)
  assert(invitation(link))
  assert(!link.includes('pin=')&&!link.includes('Māia'))
  await image(a,'walk-invite')
  await a.click('#close')
  const url=new URL(link)
  url.searchParams.set('debug','')
  url.searchParams.set('gpuDebug','')
  url.searchParams.set('q','1')
  url.searchParams.set('traffic','still')
  await load(b,url.href)
  await b.fill('#partyName','Tui')
  assert.equal(await b.textContent('#partyJoin'),'Join walk')
  assert.equal(await b.evaluate(()=>window.transports),0)
  await b.click('#partyJoin')
  await Promise.all([people(a,2),people(b,2),visible(a,'Tui'),visible(b,'Māia')])
  await image(b,'walk-roster')
  await b.click('#close')
  await b.waitForTimeout(600)
  await image(b,'walk-guest')
  const start=await b.evaluate(()=>region.visitors[0].z)
  await a.keyboard.down('w')
  try{
    await b.waitForFunction(z=>Math.abs(region.visitors[0].z-z)>.9,start)
    await image(b,'walk-motion')
  }finally{await a.keyboard.up('w')}
  await a.evaluate(()=>pilot.advance(0,0,view.camera.rotation.y+Math.PI,-.145))
  await a.waitForTimeout(700)
  await image(a,'walk-host')
  await b.click('#openMini')
  const mark=b.locator('.mapPane > svg > g').first()
  await mark.waitFor()
  const xy=await mark.evaluate(node=>{
    const p=node.getScreenCTM()
    return {x:p.e,y:p.f}
  })
  await b.mouse.click(xy.x,xy.y)
  await b.waitForFunction(()=>!document.getElementById('walkHere').hidden)
  assert.match(await b.textContent('#mapChoice'),/Māia/)
  await image(b,'walk-map')
  await b.click('#walkHere')
  await b.waitForSelector('#atlas',{state:'hidden'})
  await visible(b,'Māia')
  await b.keyboard.press('u')
  await b.click('#partyMembers button')
  await b.waitForSelector('#guide',{state:'hidden'})
  await visible(b,'Māia')
  const space=await b.evaluate(()=>{
    const [x,z]=pilot.currentURL().searchParams.get('here').split(',').map(Number)
    const p=region.visitors[0]
    return Math.hypot(x-p.x,z-p.z)
  })
  assert(space>1.25&&space<4.2)
  await b.keyboard.press('u')
  await b.setViewportSize({width:360,height:720})
  await b.waitForTimeout(450)
  await image(b,'walk-phone')
  assert(await b.evaluate(()=>{const el=document.getElementById('guide');return el.scrollWidth<=el.clientWidth+1}))
  await b.click('#partyLeave')
  await Promise.all([people(a,1),people(b,0)])
  await a.waitForFunction(()=>!region.visitors?.length&&!region.traffic.visibleVisitors)
  assert.equal(await a.locator('#openMini > svg').count(),0)
  await b.fill('#partyAddress',link)
  await b.click('#partyJoin')
  await Promise.all([people(a,2),visible(a,'Tui')])
  await a.keyboard.press('u')
  await a.click('#partyLeave')
  await people(b,1)
  for(const [page,expected] of [[a,1],[b,2]]){
    const report=await page.evaluate(()=>[window.sockets,window.transports,view.gpu.stats.errors,view.gpu.stats.unknown,view.gpu.stats.missed])
    assert.deepEqual(report,[0,expected,[],[],0])
  }
  await b.click('#partyLeave')
  await people(b,0)
  assert.deepEqual(issues,[])
  console.log('Two WebGPU clients passed invitation, opt-in, movement, map, meeting, mobile layout, departure, rejoin and zero WebSockets.')
}finally{
  // Close both active WebGPU pages before shutting down the browser.
  try{
    await Promise.all(browser.contexts().map(context=>context.close()))
  }finally{
    await browser.close()
  }
}
