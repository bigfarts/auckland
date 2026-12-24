// Revisit ordinary streets from the actual map index. A deterministic
// sample, balanced by distance and bearing, keeps the review independent
// of saved viewpoints or the area most recently edited.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {district} from './district.mjs'
import {toRegion} from '../src/auckland/archive.js'

const data=readFileSync(new URL('../Auckland-data/names.js',import.meta.url),'utf8')
const {streets}=JSON.parse(gunzipSync(Buffer.from(data.split('"')[3],'base64')))
const bins=Array.from({length:32},()=>[])
const seed=Number(process.env.SEED||42)
for(const [street,sub,x,z,count] of streets){
  if(!street||!sub||count<14)continue
  const distance=Math.hypot(x,z)
  const r=distance<2800?0:distance<7600?1:distance<16200?2:3
  const sector=Math.floor((Math.atan2(z,x)/Math.PI+1)*4)%8
  let h=seed
  for(const t of street+sub)h=Math.imul(h^t.charCodeAt(0),16777619)
  bins[r*8+sector].push({street,sub,x,z,id:h>>>0})
}
// Some outer sectors are ocean. Fill from the same ring, never taking
// two addresses in the same suburb if others are available.
const seen=new Set(),walks=[]
for(let i=0;i<bins.length;i++){
  let choice
  for(let step=0;step<8&&!choice;step++){
    const list=bins[(i&~7)+(i+step)%8]
    choice=list.sort((a,b)=>a.id-b.id).find(a=>!seen.has(a.sub))
  }
  if(!choice)choice=bins[i].find(p=>!walks.includes(p))
  if(!choice)continue
  seen.add(choice.sub)
  walks.push(choice)
}
const {world,area}=district()
const samples=process.env.SAMPLES?.split(',').map(Number)
const records=[]
for(const [i,a] of walks.entries()){
  if(samples&&!samples.includes(i))continue
  const {street,sub,x,z}=a
  area(x,z,386)
  const pose=world.spawn(x,z,false,street)
  assert.equal(pose.length,4)
  assert(pose.every(Number.isFinite))
  const stemCount=Array.from(world.trees(pose[0],pose[1],40)).length
  records.push({i,street,sub,x,z,pose,stemCount})
  console.log(i,sub,street,stemCount,pose.map(x=>+x.toFixed(4)).join(','))
}
assert(records.length)
if(!process.argv.includes('--list')){
  const out=process.env.OUT||'screens/survey'
  const quality=Number(process.env.QUALITY??1)
  const date=process.env.DATE||'2027-02-15'
  const url=new URL(process.env.URL||'http://127.0.0.1:5196/')
  url.search='?debug&traffic=still&q='+quality+'&date='+date+'&weather='+(process.env.WEATHER||'clear')+
    '&hour='+(process.env.HOUR||'14:26')+'&here='+records[0].pose.join(',')
  mkdirSync(out,{recursive:true})
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
  try{
    const page=await browser.newPage({viewport:{width:1320,height:866},reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(/GL_INVALID|VALIDATE_STATUS|Shader Error|Missing .+aterial/.test(e.text()))errors.push(e.text().slice(0,2400))})
    page.setDefaultTimeout(135000)
    await page.goto(url.href)
    await page.waitForSelector('#loading',{state:'detached'})
    await page.addStyleTag({content:'#hud,#notice{display:none!important}'})
    for(const row of records){
      const {pose,street,sub,x,z,i}=row
      await page.evaluate(async target=>{
        await pilot.visit(target)
        await view.finishProbes?.(view.camera.position)
        view.refreshSun()
      },{pose,sub,arrival:{street,x,z}})
      await page.waitForFunction(()=>{
        const {outlook,ortho}=region.horizon
        return !region.marina?.active&&!region.marina?.queue?.length&&outlook.enabled.value&&
          !outlook.pending.size&&!outlook.queue.length&&!ortho.running&&!ortho.queue.length
      })
      await page.waitForFunction(()=>view.info.sample>=view.samples)
      assert.deepEqual(errors,[])
      const state=await page.evaluate(()=>{
        const {x,y,z}=view.camera.position,{triangles,calls}=view.info
        const h=region.floor(x,z)
        return {x,y,z,missing:[...region.horizon.outlook.failed],blocked:region.blocked(x,z,h),label:region.label(x,z),calls,triangles,
          error:view.gpu.stats.active?view.gpu.stats.errors.length+view.gpu.stats.missed:-1,url:location.search}
      })
      const [u,v]=toRegion(state.x,state.z)
      row.observation=state
      assert.equal(state.error,0)
      assert.deepEqual(state.missing,[],street+' has incomplete horizon tiles')
      assert(Number.isFinite(state.y))
      assert(Math.hypot(u-x,v-z)<450)
      console.log('Rendered',i,state.label,state.blocked?'blocked':'clear',state.triangles,state.calls)
      await page.screenshot({path:join(out,i+'.jpg'),quality:95})
      writeFileSync(join(out,'report.json'),JSON.stringify(records,null,2)+'\n')
    }
    assert.deepEqual(records.filter(r=>r.observation.blocked).map(r=>r.street),[])
    console.log(records.length,'street arrivals and renders verified')
    await page.close()
  }finally{
    const timeout=setTimeout(()=>{console.error('Chrome did not finish shutting down');process.exit(2)},24000)
    await browser.close()
    clearTimeout(timeout)
  }
}
