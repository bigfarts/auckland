// node test/sky-weather.mjs checks the survey tables and transformations.
// URL=http://127.0.0.1:5196/ Q=1 node test/sky-weather.mjs adds WebGPU checks.
// Add PHOTO=1 to verify high-resolution captures and cancellation.
import {installManualFrames} from './webgpu-frames.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DataUtils,HalfFloatType,Matrix3,Vector2,Vector3,Vector4} from 'three'
import {observer,cityInstant,ephemeris} from '../src/auckland/celestial.js'
import {starRotation,lunarRotation} from '../src/auckland/sky-weather-stars.js'
import {nearbyLight,urbanEmission} from '../src/auckland/sky-weather-urban.js'
import {readForecast,weatherURL} from '../src/auckland/forecast.js'
import {weatherUniforms} from '../src/auckland/weather-uniforms.js'
import {Climate,climateQuery} from '../src/auckland/climate.js'
import {cloudField,iceTurn,projectLayers} from '../src/auckland/sky-weather-strata.js'

const fieldAt=t=>cloudField(t,new Vector3())
const highAt=t=>iceTurn(t,new Vector2()).add(new Vector2(1,0))
const summer=cityInstant('2027-12-20',808)
const winter=cityInstant('2027-07-15',808)
assert.deepEqual(fieldAt(summer),fieldAt(summer))
assert.ok(fieldAt(summer).distanceTo(fieldAt(winter))>1)
assert.ok(highAt(summer).distanceTo(highAt(winter))>.5)
for(const d of ['2027-01-01','2027-04-04','2027-09-26','2028-02-29']){
  const midnight=cityInstant(d,0)
  for(const hour of [0,2,3,4]){
    const t=midnight+3600000*hour
    assert.ok(Math.abs(highAt(t).length()-1)<1e-12)
    assert.ok(highAt(t-1000).distanceTo(highAt(t))<.00002)
    assert.ok(fieldAt(t-1000).distanceTo(fieldAt(t))<.00031)
  }
}

// The issue time is local to the test. The layered fixture follows the
// Auckland model's 15-minute, 33% total, 26/17/1% low/middle/high report.
const current={
  time:Math.floor(Date.now()/1000),interval:900,temperature_2m:21.2,relative_humidity_2m:78,
  dew_point_2m:17.3,precipitation:.05,weather_code:51,cloud_cover:33,
  cloud_cover_low:26,cloud_cover_mid:17,cloud_cover_high:1,visibility:10100,
  wind_speed_10m:4,wind_direction_10m:20,wind_gusts_10m:10.5
}
const report=readForecast({current})
assert.equal(report.cloud,.33)
assert.deepEqual([report.cloudLow,report.cloudMid,report.cloudHigh,report.layerWeight],[.26,.17,.01,1])
assert.equal(readForecast({current:{...current,cloud_cover_high:null}}).layerWeight,0)
assert.throws(()=>readForecast({current},(current.time+7200)*1000))
const fractions=new Vector4(),projected=new Vector4()
for(let y=-.2;y<1.01;y+=.05){
  let previous=[0,0,0,1]
  for(let i=0;i<=100;i++){
    const p=i/100
    const next=projectLayers(fractions.set(p,p,p,1),y,projected).toArray()
    assert.ok(next.every((v,k)=>v>=previous[k]&&v<=1))
    if(!i||i===100)assert.deepEqual(next,[p,p,p,1])
    previous=next
  }
}
for(const raw of ['-1,0,1','0.3,,.9','1,2,3','0.26,.52','0.26,hello,0.12']){
  assert.equal(climateQuery(new URLSearchParams({layers:raw})).layers,undefined)
}
const station=()=>({camera:{position:new Vector3()},weather:weatherUniforms(new Vector3()),invalidate(){}})
// A summer/winter change affects orbital flux and air mass differently.
{
  const clock=new Climate(station(),new URLSearchParams())
  assert.equal(clock.u.solarScale.value,1)
  clock.set({weather:'clear',date:'2027-01-04',hours:12.5,immediate:true})
  const summer=clock.u.solarScale.value**2
  assert(clock.data.sun.apparent>64)
  clock.set({date:'2027-07-04'})
  const winter=clock.u.solarScale.value**2
  assert(clock.data.sun.apparent<33)
  assert(summer/winter>1.067&&summer/winter<1.072)
  assert.equal(clock.u.cloudCover.value,0)
  assert.equal(clock.target.visibility,80000)
  const calm={weather:'mist',hours:7.79,immediate:true}
  clock.set(calm)
  const extinction=clock.u.mistDensity.value
  assert(clock.u.fogHeight.value<24)
  clock.set({hours:13})
  assert.equal(clock.u.fogHeight.value,27.7)
  clock.set({date:'2027-04-04',wind:6,bearing:45,immediate:true})
  assert(clock.u.fogHeight.value>108)
  const replay=new Climate(station(),clock.url(new URL('https://example.org/')).searchParams)
  assert.equal(replay.u.fogHeight.value,clock.u.fogHeight.value)
  clock.set({bearing:225,immediate:true})
  assert.equal(clock.u.fogHeight.value,27.7)
  assert.equal(clock.u.mistDensity.value,extinction)
  assert.equal(clock.target.visibility,745)
  clock.set({weather:'original'})
  assert.equal(clock.u.solarScale.value,1)
  assert.equal(clock.u.fogHeight.value,27.7)
  console.log('Sun–Earth distance, fog profiles, wind and visibility checked')
}
const originalFetch=globalThis.fetch
try{
  let polls=0
  globalThis.fetch=async(url,options)=>{
    polls++
    assert.equal(url,weatherURL)
    assert.equal(options.credentials,'omit')
    const q=new URL(url).searchParams
    assert.equal(q.get('latitude'),'-36.8485')
    assert.equal(q.get('longitude'),'174.7633')
    assert.ok(q.get('current').split(',').includes('cloud_cover_high'))
    return {ok:true,json:async()=>({current})}
  }
  const city=new Climate(station(),new URLSearchParams('weather=broken'))
  assert.ok(await city.live())
  for(let i=0;i<410;i++)city.advance(.05)
  assert.deepEqual(city.u.cloudLayers.value.toArray(),[.26,.17,.01,1])
  const snapshot=city.url(new URL('https://example.test/app/'))
  const replay=new Climate(station(),snapshot.searchParams)
  assert.equal(replay.liveStatus,'off')
  assert.equal(replay.target.cloud,.33)
  assert.deepEqual(replay.u.cloudLayers.value.toArray(),[.26,.17,.01,1])
  assert.equal(polls,1)
  city.set({wind:8,immediate:true})
  assert.equal(city.liveStatus,'off')
  assert.deepEqual(city.u.cloudLayers.value.toArray(),[.26,.17,.01,1])
  city.set({cloud:.723})
  city.advance(.06)
  assert.ok(city.u.cloudLayers.value.w>0&&city.u.cloudLayers.value.w<1)
  for(let i=0;i<180;i++)city.advance(.05)
  assert.deepEqual(city.u.cloudLayers.value.toArray(),[0,0,0,0])
  assert.equal(city.u.cloudCover.value,.723)
  assert.ok(!city.url(snapshot).searchParams.has('layers'))
  city.set({layers:[0,0,1],immediate:true})
  assert.equal(city.target.cloud,1)
  assert.ok(city.u.cloudCover.value<.5)
  city.set({weather:'clear',immediate:true})
  assert.equal(city.u.cloudLayers.value.w,0)
}finally{
  globalThis.fetch=originalFetch
}
console.log('Layered report, offline replay and coverage slider checked')

const asset=name=>readFileSync(new URL('../public/assets/atmosphere/'+name,import.meta.url))
for(const stem of ['cirrus','stratus','galaxy','lunar']){
  const image=asset(stem+'.webp')
  assert.equal(image.toString('ascii',8,12),'WEBP')
  assert.equal(image.length,image.readUInt32LE(4)+8)
}
const sunrise=asset('sunrise.png')
assert.equal(sunrise.readUInt32BE(16),160)
assert.equal(sunrise.readUInt32BE(20),96)
const stars=asset('stars.bin')
assert.equal(stars.length%6,0)
assert.ok(stars.length/6>3600)
const catalogued=(ra,dec,mag)=>{
  for(let i=0;i<stars.length;i+=6){
    const x=360*stars.readUInt16LE(i)/65535,y=180*stars.readUInt16LE(i+2)/65535-90
    if(Math.abs(x-ra)<.03&&Math.abs(y-dec)<.03&&Math.abs(stars[i+4]/32-2-mag)<.05)return true
  }
  return false
}
assert.ok(catalogued(101.287,-16.716,-1.46),'Sirius')
assert.ok(catalogued(95.988,-52.696,-.74),'Canopus')
assert.ok(catalogued(186.65,-63.10,.76),'Acrux')
assert.ok(catalogued(191.93,-59.69,1.25),'Mimosa')
assert.ok(catalogued(187.79,-57.11,1.64),'Gacrux')
const city=urbanEmission(asset('urban.bin'))
const skyAt=(x,z)=>nearbyLight(city,{x,z})
assert.ok(skyAt(1.6,-.21)>.8,'CBD')
assert.ok(skyAt(-.5,16)>.7,'Manukau')
assert.ok(skyAt(25,-32)<.2,'Hauraki Gulf')
city.dispose()

const spin=new Matrix3(),rotation=new Matrix3(),body=new Matrix3()
const site=observer(0,0),j2000=Date.UTC(2000,0,1,12)
starRotation(rotation,spin,site,0,j2000)
assert.ok(new Vector3(site.cl,0,site.sl).applyMatrix3(rotation).distanceTo(new Vector3(0,1,0))<1e-6)
for(let i=0;i<31;i++){
  const epoch=cityInstant('2026-12-01',30)+i*86400000
  const {sidereal,moon}=ephemeris(epoch,site)
  starRotation(rotation,spin,site,sidereal,epoch)
  lunarRotation(body,spin,rotation,epoch)
  assert.ok(Math.abs(rotation.determinant()-1)<1e-6&&Math.abs(body.determinant()-1)<1e-6)
  const southPole=new Vector3(0,0,-1).applyMatrix3(rotation)
  assert.ok(Math.abs(southPole.y+site.sl)<.003)
  const centre=new Vector3(...moon.vector).negate().applyMatrix3(body)
  assert.ok(centre.x>.972,'Lunar near side should face Earth')
}
console.log(stars.length/6,'stars, mapped urban skyglow and a month of lunar orientations checked')

if(process.env.URL){
  const {chromium}=await import('playwright-core')
  const quality=Number(process.env.Q??1),errors=[]
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
  try{
    const page=await browser.newPage({viewport:{width:1080,height:640},reducedMotion:'reduce'})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{
      if(m.type()==='error'||/GPUValidationError/.test(m.text()))errors.push(m.text().slice(0,640))
    })
    await page.addInitScript(()=>{
      addEventListener('error',e=>window._weatherLoadError=e.message)
      addEventListener('walk-load-failure',e=>window._weatherLoadError=e.detail.message)
    })
    const url=process.env.URL+'?debug&probes=0&traffic=0&q='+quality+
      '&weather=original&here=-458,-3346,-2.518,-.154,97.7,39.8'
    await page.addInitScript(installManualFrames)
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000})
    try{
      await page.waitForFunction(()=>window._weatherLoadError||window.view?.sky&&view.climate&&window.region,null,{timeout:120000})
      const fatal=await page.evaluate(()=>window._weatherLoadError)
      if(fatal)throw Error(fatal)
    }catch(error){
      if(errors.length)console.error(errors.slice(0,4))
      throw error
    }
    const first=await page.evaluate(()=>{
      const {weather,climate,sky}=view
      const initial=[weather.weatherMode.value,weather.weatherSky.value,sky.ready]
      climate.set({weather:'broken',date:'2026-12-18',hours:6+4/60,immediate:true})
      sky.update(true)
      return initial
    })
    assert.deepEqual(first,[0,null,false])
    await page.waitForFunction(()=>view.sky.ready,null,{timeout:30000})
    const maps=await page.evaluate(()=>manualFrames(async()=>{
      const {renderer,weather:w,climate,sky,scene,info}=view
      const sphere=scene.children.find(n=>n.renderOrder===100).material
      const original=renderer.getRenderTarget()
      async function read(texture,x=.5,y=.5){
        const rt=texture.renderTarget
        const data=info.hdr?new Uint16Array(256):new Uint8Array(256)
        await view.gpu.read(rt,Math.round((rt.width-8)*x),Math.round((rt.height-8)*y),8,8,data)
        if(info.hdr&&data.some(v=>(v&0x7c00)===0x7c00))throw Error('Nonfinite radiance')
        return data.some((v,i)=>i%4!==3&&v!==0)
      }
      async function density(){
        const rt=w.cloudShadow.value.renderTarget
        const data=new Uint8Array(rt.width*rt.height*4)
        await view.gpu.read(rt,0,0,rt.width,rt.height,data)
        let sum=0
        for(let i=0;i<data.length;i+=4)sum+=data[i]
        return sum/(255*rt.width*rt.height)
      }
      async function change(weather,hours,layers){
        climate.set({weather,hours,layers,immediate:true})
        sky.update(true)
        return density()
      }
      const sunrise=await density(),skyMap=w.weatherSky.value
      const clear=await change('clear',13),cloud=await change('broken',13)
      const footprint=w.cloudShadowBox.value.clone()
      const target=renderer.getRenderTarget()
      const reuse=!sky.update(false)
      const light=await read(skyMap,.51,.78)&&await read(skyMap,.21,.98)&&await read(sphere.uniforms.skyFocus.value,.5,.72)
      const rain=await change('squall',13)
      async function inversion(){
        const rt=w.cloudShadow.value.renderTarget,size=rt.width
        const data=new Uint8Array(size*size*4)
        await view.gpu.read(rt,0,0,size,size,data)
        // Both spare channels must tile under wind advection, independent
        // of the shadow camera's origin and daylight availability.
        let seam=0
        const span=[]
        for(const c of [1,2]){
          let low=255,high=0
          for(let i=c;i<data.length;i+=4){
            low=Math.min(low,data[i])
            high=Math.max(high,data[i])
          }
          span.push(high-low)
          for(let i=0;i<size;i++){
            const row=4*size*i+c,col=4*i+c
            seam=Math.max(seam,Math.abs(data[row]-data[row+4*(size-1)]),
              Math.abs(data[col]-data[col+4*size*(size-1)]))
          }
        }
        return {seam,span}
      }
      await change('mist',13)
      const layer=await inversion()
      await change('mist',.5)
      const night=await inversion()
      // Sky alpha records transmission through all three decks. The
      // shadow pass alone would miss a residual photographic cirrus veil.
      async function highCloud(record){
        const rt=skyMap.renderTarget
        const n=rt.width*16
        const data=info.hdr?new Uint16Array(4*n):new Uint8Array(4*n)
        await view.gpu.read(rt,0,Math.floor(.75*rt.height),rt.width,16,data)
        const opaque=info.hdr?0x3c00:255
        let coverage=0
        for(let i=3;i<data.length;i+=4){
          if(data[i]<opaque)coverage++
          if(record)record.push(data[i])
        }
        return coverage
      }
      await change('clear',13)
      const clearCover=await highCloud()
      for(const date of ['2027-07-15','2027-12-20']){
        climate.set({date,immediate:true})
        sky.update(true)
        if(await highCloud())throw Error('Wisps visible on a clear day '+date)
      }
      // Exercise the last, sub-threshold frame of a preset change.
      // With no movement, waiting for a cache timeout can otherwise
      // leave traces in the panorama for several seconds.
      climate.set({weather:'clear',cloud:.00192,immediate:true})
      sky.update(true)
      climate.set({weather:'clear'})
      climate.advance(1.46)
      climate.advance(.01)
      if(climate.pending||w.cloudCover.value!==0)throw Error('Transition to Clear incomplete')
      if(!sky.update(false)||await highCloud())throw Error('Last cloud frame was cached')
      climate.set({weather:'broken',date:'2026-12-18',cloud:0,immediate:true})
      sky.update(true)
      const zeroCover=await highCloud()
      // Under the threshold for liquid cloud, a manual sky can have
      // filaments of thin ice. Trace them in the sky and on the ground.
      const wisps=[]
      for(const date of ['2027-07-15','2027-12-20','2027-07-15']){
        climate.set({date,hours:13+28/60,cloud:.06,immediate:true})
        sky.update(false)
        wisps.push([await highCloud(),await density()])
      }
      // In the synthetic field the upper air is dry on both of
      // these dates. Neither season forces ice on or off. An actual
      // high-cloud input takes priority even on the same dry date.
      for(const date of ['2027-01-15','2027-06-13']){
        climate.set({weather:'broken',date,hours:13+28/60,cloud:.06,immediate:true})
        sky.update(false)
        if(await highCloud()||await density())throw Error('Ice persisted through dry air '+date)
        climate.set({weather:'broken',layers:[0,0,.58],immediate:true})
        sky.update(false)
        if(!await highCloud()||!await density())throw Error('Ice report suppressed by dry air '+date)
      }
      climate.set({date:'2026-12-18',hours:13,cloud:0,immediate:true})
      sky.update(false)
      if(await density()!==0)throw Error('Residual cirrus shadow')
      const empty=await change('broken',13,[0,0,0])
      const ice=await change('broken',13,[0,0,1])
      const iceCover=await highCloud()
      // Isolate the ice deck. Cumulus or the seasonal change in sun
      // colour must not be able to pass this test. Change only the
      // date and exercise the normal cache path in both directions.
      climate.set({weather:'broken',layers:[0,0,.58],immediate:true})
      const mask=async date=>{
        climate.set({date})
        if(!sky.update(false))throw Error('Cached high cloud for '+date)
        const {x,y,z,w:weight}=w.cloudLayers.value
        if(x||y||z!==.58||weight!==1)throw Error('Selected cloud layers changed')
        const frame=[]
        if(!await highCloud(frame))throw Error('Missing ice deck for '+date)
        return frame
      }
      const july=await mask('2027-07-15'),dec=await mask('2027-12-20'),again=await mask('2027-07-15')
      const step=info.hdr?8:1 // approximately 1/255 transmission near 1
      let shifted=0
      for(let i=0;i<july.length;i++){
        if(july[i]!==again[i])throw Error('Paused ice deck did not repeat')
        if(Math.abs(july[i]-dec[i])>=step)shifted++
      }
      const iceShift=shifted/july.length
      climate.set({date:'2026-12-18'})
      const mid=await change('broken',13,[0,1,0])
      const mixed=await change('broken',13,[.26,.17,.01])
      if(!await read(skyMap,.47,.63))throw Error('Missing layered radiance')
      await change('clear',.5)
      return {size:[skyMap.image.width,skyMap.image.height],mips:skyMap.generateMipmaps,
        sunrise,clear,cloud,rain,layer,night,wisps,empty,ice,iceShift,mid,mixed,light,reuse,clearCover,zeroCover,iceCover,
        restored:target===original,extent:footprint.z}
    }))
    assert.equal(maps.size[0],2*maps.size[1])
    assert.ok(maps.mips&&maps.light&&maps.reuse&&maps.restored&&maps.extent>0)
    assert.equal(maps.sunrise,0)
    assert.equal(maps.clear,0)
    assert.equal(maps.clearCover,0)
    assert.equal(maps.zeroCover,0)
    assert(maps.wisps.every(([cover,shade])=>cover>0&&shade>0&&shade<.02))
    assert.notDeepEqual(maps.wisps[0],maps.wisps[1])
    assert.deepEqual(maps.wisps[0],maps.wisps[2])
    assert.ok(maps.iceCover>100&&maps.iceShift>.05)
    assert.ok(maps.cloud>.06&&maps.cloud<.89&&maps.rain>.89)
    assert.ok(maps.layer.seam<=3&&maps.layer.span.every(s=>s>117))
    assert.deepEqual(maps.layer,maps.night)
    assert.equal(maps.empty,0)
    assert.ok(maps.ice>.04&&maps.ice<.42&&maps.mid>.71)
    assert.ok(maps.mixed>.008&&maps.mixed<.65)
    await page.waitForFunction(()=>view.sky.ready&&view.scene.getObjectByName('Southern stars')?.visible,null,{timeout:30000})
    if(process.env.PHOTO){
      const {checkEXR,checkGainMap}=await import('./film.mjs')
      const {jpeg,exr,...film}=await page.evaluate(async()=>{
        const {scene,sky,climate,photo,info}=view
        climate.set({weather:'broken',hours:6.2,immediate:true})
        view.draw()
        const fields=scene.children.find(n=>n.renderOrder===100).material.uniforms
        const original=fields.skyFocus.value,projection=fields.skyWindow.value.clone()
        const controller=new AbortController()
        const encoded=file=>new Promise((resolve,reject)=>{
          const reader=new FileReader()
          reader.onload=()=>resolve(reader.result.split(',')[1])
          reader.onerror=()=>reject(reader.error)
          reader.readAsDataURL(file.blob)
        })
        let live,disposed=0,samples=0,aborted=false
        const watch=()=>{
          if(!info.photographing)throw Error('Frame loop resumed before film readback')
          if(!samples)view.resize()
          const t=fields.skyFocus.value
          if(t===original||t.name!=='Photographic sky')throw Error('Missing film sky')
          if(!live){
            live=t
            live.renderTarget.addEventListener('dispose',()=>disposed++)
          }
          if(live!==t||sky.update(true))throw Error('Sky changed during exposure')
          samples++
        }
        const options={edge:580,samples:1,limit:480,progress:watch}
        const saving=photo(options)
        // The first exposure owns the tile buffers from metering through
        // readback. A second request must leave those attachments alone.
        const second=await photo(options).then(()=>null,error=>error.message)
        if(second!=='A photograph is already in progress')throw Error('Overlapping exposures')
        const file=await saving
        const width=live.image.width
        live=null
        const exr=info.hdr?await encoded(await photo({...options,exr:true})):null
        live=null
        try{
          await photo({...options,signal:controller.signal,progress(){watch();controller.abort()}})
        }catch(error){
          if(error.name!=='AbortError')throw error
          aborted=true
        }
        const restored=!info.photographing&&fields.skyFocus.value===original&&projection.equals(fields.skyWindow.value)
        const jpeg=info.hdr?await encoded(file):null
        climate.set({weather:'clear',hours:.5,immediate:true})
        sky.update(true)
        return {aborted,disposed,samples,restored,width,size:file.blob.size,dims:[file.width,file.height],jpeg,exr}
      })
      if(exr){
        assert.deepEqual(checkEXR(Buffer.from(exr,'base64')),film.dims)
        assert.deepEqual(checkGainMap(Buffer.from(jpeg,'base64')),film.dims)
      }
      assert.equal(film.disposed,exr?3:2)
      assert.equal(film.samples,exr?5:3)
      assert.ok(film.aborted&&film.restored&&film.width>580&&film.size>1000)
      console.log('Tiled still and cancellation',film)
    }
    // A sky map alone cannot reveal a second pass through maritime air.
    // Look away from the late-afternoon sun and read the resolved frame at
    // the real camera clip distance, including the GPU's depth arithmetic.
    const clearSky=await page.evaluate(halfFloat=>manualFrames(async()=>{
      const {camera,climate,sky}=view
      const initial=camera.rotation.clone()
      camera.rotation.set(.5,-.275,0,'YXZ')
      climate.set({weather:'clear',date:'2019-02-11',hours:18+1/3,immediate:true})
      sky.update(true)
      view.invalidate()
      const rt=view.draw()
      const hdr=rt.texture.type===halfFloat
      const samples=hdr?new Uint16Array(256):new Uint8Array(256)
      await view.gpu.read(rt,(rt.width>>1)-4,(rt.height>>1)-4,8,8,samples)
      camera.rotation.copy(initial)
      view.invalidate()
      return {hdr,pixels:Array.from(samples)}
    }),HalfFloatType)
    const rgb=[0,0,0]
    clearSky.pixels.forEach((v,i)=>{
      if(i%4<3)rgb[i%4]+=(clearSky.hdr?DataUtils.fromHalfFloat(v):v/255)/64
    })
    assert.ok(rgb[2]-rgb[0]>.27&&rgb[2]>rgb[1]&&rgb[1]>rgb[0],'Resolved clear sky '+rgb)
    const restored=await page.evaluate(()=>{
      const {scene,climate,sky}=view
      view.draw()
      const points=scene.getObjectByName('Southern stars')
      const count=points.geometry.attributes.position.count
      climate.set({weather:'original',immediate:true})
      const drew=sky.update(true)
      return [count,points.visible,drew,view.gpu.stats.active?view.gpu.stats.errors.length+view.gpu.stats.missed:-1]
    })
    assert.deepEqual(errors,[])
    assert.deepEqual(restored,[stars.length/6,false,false,0])
    console.log('Sky quality',quality,maps)
    await page.close()
  }finally{await browser.close()}
}
