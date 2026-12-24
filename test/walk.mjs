import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'

const root=process.env.URL||pathToFileURL(resolve('Auckland.html')).href
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
await mkdir('screens',{recursive:true})
async function start(settings={},quality=1){
  const page=await browser.newPage({viewport:{width:1536,height:960},...settings})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||m.text().includes('Could not prepare the view of '))errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+': '+r.status())})
  const begin=Date.now()
  await page.goto(root+'?debug&q='+quality)
  await page.waitForFunction(()=>window.view?.info.sample===window.view?.samples&&window.view!==undefined,undefined,{timeout:60000})
  console.log('Ready after',Date.now()-begin,'ms',await page.evaluate(()=>[view.info,view.renderer.domElement.width,view.renderer.domElement.height]))
  return page
}
async function shot(page,id){
  await page.waitForTimeout(520)
  await page.screenshot({path:'screens/'+id+'.jpg',quality:95})
}
try{
  const page=await start()
  const at=async(n)=>page.waitForFunction(n=>Number.isFinite(+new URL(location.href).searchParams.get('here')?.split(',')[0])&&
    document.getElementById('street').textContent===n&&view.info.sample>=view.samples,n,{timeout:90000})
  const get=()=>page.evaluate(()=>[...view.camera.position.toArray(),view.camera.rotation.y,view.camera.fov])
  const startPos=await get()
  await page.keyboard.down('w')
  const times=await page.evaluate(async()=>{
    const timings=[]
    for(let i=0;i<90;i++)timings.push(await new Promise(requestAnimationFrame))
    return timings.slice(1).map((t,i)=>t-timings[i])
  })
  const fps=1000*times.length/times.reduce((s,t)=>s+t,0)
  console.log('Walking FPS',fps.toFixed(1),'median',times.sort((a,b)=>a-b)[44],'ms, p95',times[84],'ms')
  await page.keyboard.up('w')
  assert.ok((await get())[0]>startPos[0]+.66)
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(280)
  await page.keyboard.up('ArrowLeft')
  assert.ok((await get())[3]>startPos[3]+.1)
  await page.keyboard.down('c')
  await page.waitForTimeout(270)
  assert.ok((await get())[4]<38)
  await page.keyboard.up('c')
  await page.keyboard.press('h')
  assert.ok(await page.locator('#guide').isVisible())
  await shot(page,'help')
  await page.locator('[data-place="2"]').click()
  await at('Dominion Road')
  await shot(page,'dominion')
  assert.ok((await get())[2]>2000)
  await page.keyboard.press('1')
  await at('Picton Street')
  await page.locator('#start').click()
  await page.waitForTimeout(230)
  const locked=await page.evaluate(()=>Boolean(document.pointerLockElement))
  const follow=await page.evaluate(()=>document.querySelector("#walk").classList.contains("follow"))
  assert.ok(locked||follow)
  if(follow)await page.keyboard.press("Escape")
  console.log('Mouse look',locked?'native pointer lock':'in-window fallback')
  if(locked){
    await page.evaluate(()=>document.exitPointerLock())
    await page.waitForTimeout(150)
  }
  await page.keyboard.press('m')
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'false')
  await page.keyboard.press('i')
  await shot(page,'picton')
  await page.keyboard.press('2')
  await at('Alma Street')
  await shot(page,'northcote')
  await page.keyboard.press('4')
  await at('New Lynn Station')
  await shot(page,'newLynn')
  await page.keyboard.press('1')
  await at('Picton Street')
  // Turn toward a surveyed building and sprint until a fence, a parked
  // vehicle or the wall stops us, keeping the camera outside the building.
  const walk=await page.evaluate(()=>{
    go(-21,0,-Math.PI,0)
    const start=view.camera.position.clone()
    const {d,x,z}=pilot.advance(0,36)
    return {d,x,z,blocked:pilot.blocked(x,z+.065),start:start.toArray()}
  })
  console.log('Kerb and frontage collision',walk)
  assert.ok(walk.blocked&&walk.d>1&&walk.d<36)
  // This storefront uses polygon clipping in a tile worker. In a
  // classic-script bundle a block-scoped stair helper once displaced
  // the clipper after both functions received the same mangled name.
  await page.evaluate(()=>pilot.visit({pose:[-3230.6421,-14021.72083,3.10551,-.1671]}))
  await page.waitForFunction(()=>view.info.sample>=view.samples)
  const store=await page.evaluate(()=>[view.info.triangles,view.gpu.stats.active?view.gpu.stats.errors.length+view.gpu.stats.missed:-1])
  assert.ok(store[0]>100000&&store[1]===0,'Clipped shopfront failed to render')
  await page.close()
  const phone=await start({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2},0)
  const startX=await phone.evaluate(()=>view.camera.position.x)
  await shot(phone,'phone')
  const session=await phone.context().newCDPSession(phone)
  const send=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
  await send('touchStart',88,660);await send('touchMove',92,578)
  await phone.waitForTimeout(700)
  await send('touchEnd')
  assert.ok((await phone.evaluate(()=>view.camera.position.x))>startX+.46)
  await send('touchStart',326,337);await send('touchMove',210,369);await send('touchEnd')
  await phone.waitForTimeout(160)
  assert.ok(await phone.evaluate(()=>view.camera.rotation.y>-1.32))
  const gesture=(type,...points)=>session.send('Input.dispatchTouchEvent',{type,
    touchPoints:points.map(([x,y],id)=>({id,x,y}))})
  const before=await phone.evaluate(()=>[view.camera.position.x,view.camera.rotation.y])
  await gesture('touchStart',[89,676],[306,377])
  await gesture('touchMove',[88,610],[229,389])
  await phone.waitForTimeout(550)
  await gesture('touchEnd')
  const after=await phone.evaluate(()=>[view.camera.position.x,view.camera.rotation.y])
  assert.ok(after[0]>before[0]+.25&&after[1]>before[1]+.20,'Two-thumb walk and turn')
  const hud=()=>phone.locator('#hud').evaluate(el=>el.classList.contains('away'))
  await phone.waitForTimeout(2640)
  assert.equal(await hud(),false,'Moving two thumbs should leave controls enabled')
  for(const state of [true,false]){
    await gesture('touchStart',[126,502],[215,508])
    await gesture('touchEnd')
    await phone.waitForTimeout(140)
    assert.equal(await hud(),state,'Two-finger tap switches controls')
  }
  await phone.close()
  assert.deepEqual(errors,[])
  console.log('Walk checks passed')
} finally{
  if(errors.length)console.log(errors.slice(0,4))
  await browser.close()
}
