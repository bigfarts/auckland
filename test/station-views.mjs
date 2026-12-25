// Render actual streamed stations. Pass a station name or add
// @strip,u,v,azimuth,pitch in the local station frame to inspect a detail.
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {stations,trainStations,groundPoint} from '../src/auckland/station-index.js'
import {stationFloor} from '../src/auckland/station-walk.js'
const out=process.env.OUT||join(tmpdir(),'auckland-stations')
await mkdir(out,{recursive:true})
const width=Number(process.env.W)||1280,height=Number(process.env.H)||760
const child=await chromium.launchServer({channel:'chrome',headless:true,host:'127.0.0.1',
  args:['--enable-gpu','--ignore-gpu-blocklist']})
const browser=await chromium.connect(child.wsEndpoint())
const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
let errors=0,complete=false
let abort
const broken=new Promise(resolve=>abort=resolve)
page.on('pageerror',e=>{
  if(++errors<6)console.error(e.stack?.slice(0,1100)||e.message)
  abort(e)
})
page.on('console',e=>{
  if(e.type()==='error'||/Shader Error|shader failed/i.test(e.text())){
    if(++errors<6)console.error(e.text().slice(0,2203))
    if(/Shader Error|shader failed|TypeError:|ReferenceError:/i.test(e.text()))abort(new Error(e.text().slice(0,200)))
  }else if(process.env.VERBOSE&&e.type()==='warning')console.warn(e.text().slice(0,197))
})
function pose(spec){
  if(spec.startsWith('#'))return spec.slice(1).split(',').map(Number)
  const [name,local]=spec.split('@'),strips=stations.get(name)
  if(!strips)throw new Error('Unknown station '+name)
  if(!local){
    const p=trainStations.find(q=>q.name===strips[0].title+' Station')
    return [p.x,p.z,...p.pose]
  }
  const [k,u,v,along=0,down=0,...flight]=local.split(',').map(Number)
  const s=strips[k]
  return [...groundPoint(s,u,v),s.yaw-Math.PI/2-along*Math.PI/180,down*Math.PI/180,...flight]
}
async function settle(){
  // Some startup exceptions leave no renderer to count samples. Release
  // the browser immediately instead of idling until the loading timeout.
  const error=await Promise.race([broken,page.waitForFunction(
    ()=>window.region&&window.view&&view.info.sample>=view.samples,
    null,{timeout:98000}).then(()=>null)])
  if(error)throw error
}
const specs=process.argv.slice(2)
if(!specs.length)specs.push('Sturges Rd')
try{
  const host=process.env.URL||'http://127.0.0.1:5196/'
  const opts=process.env.OPT||'q=1&probes=0'
  for(let i=0;i<specs.length;i++){
    const spec=specs[i],pos=pose(spec)
    const deck=spec.includes('@')&&pos.length===4?stationFloor(pos[0],pos[1]):null
    if(!i){
      await page.goto(host+'?debug&'+opts+'&here='+pos.join(',')+(deck!=null?'&deck='+deck:''))
      await settle()
      if(!process.env.HUD)await page.addStyleTag({content:'#hud,#notice{display:none!important}'})
    }else{
      await page.evaluate(opts=>pilot.visit(opts),{pose:pos,deck})
      await settle()
    }
    const id=spec.replace(/[^a-zA-Z0-9_.-]/g,'_')
    const stats=await page.evaluate(()=>{
      const {x,y,z}=view.camera.position
      return [region.label(x,z),...region.toRegion(x,z).slice(0,2),y,region.floor(x,z,y-1.67),view.info.sample]
    })
    console.log(id,stats.map(v=>typeof v==='number'?v.toFixed(2):v).join(' '))
    await page.screenshot({path:join(out,id+'.jpg'),quality:96})
  }
  complete=true
}finally{
  // A busy GPU can stall the Chrome shutdown handshake. Reap just this
  // test's process if it blocks another worker after the last capture.
  const watchdog=setTimeout(()=>child.kill().catch(()=>{}),3250)
  setTimeout(()=>{
    const status=child.process()
    const released=status.exitCode!==null||status.signalCode!==null
    process.exit(released&&complete&&!errors?0:1)
  },4500).unref()
  try{
    await page.close()
    await browser.close()
  }finally{
    try{await child.close()}finally{clearTimeout(watchdog)}
  }
}
if(errors)throw new Error(errors+' rendering errors')
// Playwright can retain WebSocket timers for another minute after an
// orderly Chrome shutdown. All captures and browser cleanup are awaited.
process.exit(0)
