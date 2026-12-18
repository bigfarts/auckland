// Change the calendar on an already streamed street, with no reload.
// Inspect the live tree materials, both casts and the Auckland clock.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {canopyDay,fallenLeavesVisible} from '../src/auckland/canopy-calendar.js'

assert.equal(canopyDay('2028-02-29'),60)
assert.equal(canopyDay('2026-12-31'),365)
assert.equal(canopyDay('2027-01-01'),1)
const url=new URL(process.env.URL||'http://127.0.0.1:5196/')
const quality=Number(process.env.QUALITY??1)
url.search='?debug&here=5038.176,4235.5044,-.2674,.0177&weather=clear&date=2027-02-15&hour=13:46&traffic=still&q='+quality
const out=process.env.OUT
if(out)await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const touch=process.argv.includes('--touch')
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1440,height:934},
    isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  page.setDefaultTimeout(120000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(/GL_INVALID|Shader Error|VALIDATE_STATUS|Missing .+aterial/.test(e.text()))errors.push(e.text().slice(0,1500))})
  const shot=async name=>{
    if(out)await page.screenshot({path:join(out,name+'.jpg'),quality:97})
  }
  await page.goto(url.href)
  await page.waitForSelector('#loading',{state:'detached'})
  const panel=page.locator('#climatePanel')
  const season=page.locator('#season')
  const settle=async()=>{
    await page.waitForFunction(()=>{const {outlook,ortho}=region.horizon
      return outlook.enabled.value&&!outlook.pending.size&&!outlook.queue.length&&!ortho.running&&!ortho.queue.length})
    await page.waitForFunction(()=>view.info.sample>=view.samples)
    assert.deepEqual(errors,[])
  }
  await settle()
  await shot('feb')
  const calendar=async (monthDay,label)=>{
    await page.locator('#climateButton').click()
    await panel.waitFor()
    await season.selectOption(monthDay)
    const iso='2027-'+monthDay
    await page.waitForFunction(date=>view.climate.date===date,iso)
    assert.equal(await page.locator('#sunDate').inputValue(),iso)
    assert.equal(await season.locator('option').first().textContent(),label)
    assert.equal(await page.locator('#localTime').textContent(),'13:46')
    assert(await panel.evaluate(p=>p.clientWidth>=p.scrollWidth-1))
    await shot(label+'-controls')
    await page.locator('#climateClose').click()
    await panel.waitFor({state:'hidden'})
    await settle()
    await page.waitForFunction(date=>new URL(location.href).searchParams.get('date')===date,iso)
    const result=await page.evaluate(()=>{
      const {camera,weather,renderer}=view
      let blooming=0,leaves=0
      view.scene.traverseVisible(mesh=>{
        if(mesh.material===region.mat.autumnLeaf){
          leaves++
          if(mesh.castShadow)throw Error('Hidden leaves would cast summer shadows')
        }
        if(mesh.isInstancedMesh&&mesh.material?.name?.startsWith('treeBloom'))blooming+=mesh.count
      })
      return {eye:camera.position.toArray(),day:weather.canopyDay.value,blooming,leaves,
        litter:region.mat.autumnLeaf.visible,cover:weather.cloudCover.value,error:view.gpu.stats.active?view.gpu.stats.errors.length+view.gpu.stats.missed:-1}
    })
    assert.equal(result.error,0)
    assert.equal(result.day,canopyDay(iso))
    assert.equal(result.cover,0)
    assert.equal(result.litter,fallenLeavesVisible(result.day))
    assert(result.eye.every(Number.isFinite))
    await shot(label)
    console.log(label,result.day,result.blooming,'flowering candidates')
    return result
  }
  // The height interpolation can settle one last floating-point bit.
  const stationary=(a,b)=>assert(a.every((v,i)=>Math.abs(v-b[i])<1e-7),'season moved the viewer')
  const autumn=await calendar('05-12','Autumn')
  assert(autumn.leaves>0)
  const winter=await calendar('07-15','Winter')
  stationary(winter.eye,autumn.eye)
  assert.equal(winter.blooming,0)
  const spring=await calendar('09-30','Spring')
  stationary(winter.eye,spring.eye)
  assert(spring.blooming>0)
  await page.evaluate(()=>pilot.visit({pose:[6047.25,-869.55,-2.92,.32]}))
  await settle()
  const summer=await calendar('12-20','Summer')
  assert(summer.blooming>0)
  await page.locator('#climateButton').click()
  await page.locator('#sunDate').fill('2028-02-29')
  await page.locator('#sunDate').blur()
  await page.waitForFunction(()=>view.weather.canopyDay.value===60)
  assert.equal(await season.locator('option').first().textContent(),'Summer')
  assert.deepEqual(errors,[])
  await page.close()
}finally{await browser.close()}
