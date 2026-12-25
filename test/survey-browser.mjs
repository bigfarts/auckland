// Run directly with Node. The default server exposes only the map and its
// checked-in dependencies on a temporary loopback port.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const root=new URL('../',import.meta.url)
const types={html:'text/html',css:'text/css',svg:'image/svg+xml',js:'text/javascript',
  json:'application/json',bin:'application/octet-stream'}
const outages=new Map(process.env.ATLAS_URL?[]:[
  ['/src/survey/main.js',1],['/src/survey/inspect.js',2],['/survey-data/0_-1.bin',1]
])
const server=createServer(async (req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname
    if(!/^\/(?:survey\.html|source-worker\.js|(?:src|vendor|Auckland-data|survey-data)\/[\w/.-]+)$/.test(path))throw Error()
    const remaining=outages.get(path)
    if(remaining){
      outages.set(path,remaining-1)
      res.writeHead(503,{'Cache-Control':'no-store'}).end()
      return
    }
    const file=new URL('.'+path,root)
    if(!file.href.startsWith(root.href))throw Error()
    const payload=await readFile(file)
    res.setHeader('Content-Type',types[path.split('.').pop()]||'application/octet-stream')
    res.end(payload)
  }catch{res.writeHead(404).end()}
})
const url=process.env.ATLAS_URL||await new Promise((resolve,reject)=>{
  server.on('error',reject).listen(0,'127.0.0.1',()=>resolve('http://127.0.0.1:'+server.address().port+'/survey.html'))
})
const captures=process.env.ATLAS_CAPTURES
let browser
try{
  browser=await chromium.launch({headless:true,channel:'chrome',args:['--disable-gpu']})
  for(const phone of [false,true]){
    const viewport=phone?{width:390,height:844}:{width:1440,height:917}
    const page=await browser.newPage({viewport,hasTouch:phone,isMobile:phone,reducedMotion:'reduce'})
    const errors=[],assets=[],providers=[]
    page.on('request',request=>{
      if(/^https:\/\/(?:maps\.apple\.com|www\.google\.com|kartaview\.org|www\.openstreetmap\.org|commons\.wikimedia\.org)\//.test(request.url()))
        providers.push(request.url())
    })
    page.setDefaultTimeout(35000)
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.status()+' '+r.url());assets.push(r.url())})
    page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,180))})
    // Keep a test link in this context without touching the OS clipboard.
    await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{
      value:{writeText:async value=>{window.copied=value}}
    }))
    const capture=async name=>{
      if(captures)await page.screenshot({path:captures+'/'+name+'.png'})
    }
    const ready=async ()=>{
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
      await page.waitForFunction(()=>document.querySelector('#atlas')?.dataset.ready==='true')
    }
    const summary=page.locator('#place'),map=page.locator('#atlas')
    try{
      await page.goto(url,{waitUntil:'domcontentloaded'})
      await ready()
      await capture(phone?'phone':'desktop')
      console.log(phone?'Phone':'Desktop',await summary.textContent(),await map.getAttribute('data-buildings'),'footprints')
      if(!process.env.ATLAS_URL){
        assert([...outages.values()].every(n=>n===0))
        assert.equal(await page.evaluate(()=>performance.getEntriesByType('navigation')[0].type),'navigate')
      }
      assert.equal(await summary.textContent(),'5 Victoria Road')
      assert.ok(+(await map.getAttribute('data-buildings'))>10)
      assert.ok(assets.some(t=>t.includes('Auckland-data/detail/')))
      assert.ok(!assets.some(t=>t.includes('/three.core.js')))
      assert.match(await page.locator('#record').textContent(),/Median height/)
      assert.match(await page.locator('#walk').getAttribute('href'),/snap=address/)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if(phone){
        await page.locator('#expand').tap()
        await capture('phone-detail')
        await page.locator('#expand').tap()
        const bounds=await map.boundingBox()
        const cdp=await page.context().newCDPSession(page)
        const touch=(type,r)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:r?
          [-r,r].map((d,i)=>({id:i,x:bounds.x+bounds.width/2+d,y:bounds.y+bounds.height*.5})):[]})
        const count=+(await map.getAttribute('data-buildings'))
        await touch('touchStart',39)
        await touch('touchMove',83)
        await touch('touchEnd',0)
        await ready()
        assert.ok(+(await map.getAttribute('data-buildings'))<count)
        await capture('phone-pinch')
        const centre=async ()=>{
          await page.locator('#share').tap()
          return new URL(await page.evaluate(()=>window.copied)).searchParams.get('here')
        }
        const start=await centre()
        const drag=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,
          touchPoints:x?[{id:0,x,y:bounds.y+bounds.height*.4}]:[]})
        await drag('touchStart',110)
        await drag('touchMove',210)
        await drag('touchEnd',0)
        await ready()
        assert.notEqual(await centre(),start)
        await page.setViewportSize({width:320,height:568})
        await page.goto(url)
        await ready()
        await capture('phone-small')
        assert.ok(await page.locator('#scale').isVisible())
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      }else{
        await page.locator('#help').click()
        assert.ok(await page.locator('#guide').isVisible())
        await page.keyboard.press('Escape')
        await page.locator('#share').click()
        const link=new URL(await page.evaluate(()=>window.copied))
        assert.equal(link.searchParams.get('id'),'3802335')
        assert.ok(link.searchParams.has('stamp'))
        await page.locator('#close').click()
        await map.click({position:{x:Math.round((await map.boundingBox()).width/2-25),
          y:Math.round((await map.boundingBox()).height/2+129)}})
        await page.waitForFunction(()=>document.querySelector('#place').textContent==='5 Victoria Road')
        await page.locator('#layer').selectOption('roof')
        await page.locator('#streets').click()
        await ready()
        await capture('street')
        assert.match(await page.locator('#key').innerText(),/Fitted slopes/)
        await page.locator('#visible').click()
        assert.equal(await page.locator('#visible').getAttribute('aria-pressed'),'false')
        await page.locator('#aerial').click()
        await page.locator('#query').fill('3 Picton St Freemans Bay')
        await page.keyboard.press('Enter')
        await page.waitForFunction(()=>document.querySelector('#place').textContent==='3 Picton Street')
        await ready()
        assert.match(await page.locator('#caption').textContent(),/^Building -?\d+/)
        assert.match(await page.locator('#record').textContent(),/Median height/)
        await capture('address')
        await page.locator('#query').fill('Alma Street')
        await page.waitForSelector('#results li')
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Enter')
        await page.waitForFunction(()=>document.querySelector('#place').textContent==='Alma Street')
        await ready()
        await page.locator('#query').fill('Mt Eden')
        await page.locator('#results li').first().click()
        await page.waitForFunction(()=>document.querySelector('#place').textContent==='Mount Eden')
        await ready()
        await page.keyboard.press('-')
        await ready()
        await capture('overview')
        const stale=new URL(link)
        stale.searchParams.set('stamp','0')
        await page.goto(stale.href)
        await ready()
        assert.match(await page.locator('#record').textContent(),/linked footprint has changed/)
        assert.doesNotMatch(await page.locator('#record').textContent(),/Median height/)
        const regional=new URL(link)
        regional.searchParams.set('scale','0.08')
        await page.goto(regional.href)
        await ready()
        assert.equal(await summary.textContent(),'5 Victoria Road')
        await page.goto(link.href)
        await ready()
        assert.equal(await summary.textContent(),'5 Victoria Road')
      }
      const views=new URL(url)
      views.search='here=-9084,-551&id=-156254832326&layer=street&scale=11'
      await page.goto(views.href)
      await ready()
      const record=page.locator('#record')
      await record.locator('.source-photos').waitFor({state:'attached'})
      assert.equal(await record.locator('a[href*="maps.apple.com"],a[href*="google.com/maps"]').count(),0)
      assert.match(await record.locator('.source').first().textContent(),/Windows from photos/)
      assert.match(await record.textContent(),/3 walls · 9 windows/)
      assert.match(await record.textContent(),/17 Nov 2019/)
      const photos=record.locator('.source-photos a')
      assert.equal(await photos.count(),0)
      assert.match(await record.textContent(),/KartaView 3592545 · frames 61, 100/)
      assert.equal(await page.locator('a[href*="kartaview.org"]').count(),0)
      assert(!assets.some(t=>/kartaview\.org/i.test(t)))
      if(phone)await page.locator('#expand').tap()
      await capture(phone?'walls-phone':'walls')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      views.search='here=-4184,-27694&id=-886342452&layer=street&scale=11'
      await page.goto(views.href)
      await ready()
      await record.locator('.source-photos').waitFor({state:'attached'})
      assert.match(await record.textContent(),/3 walls · 6 windows/)
      assert.match(await record.textContent(),/Angled views/)
      assert.doesNotMatch(await record.textContent(),/Frame [0-9]/)
      assert.equal(await photos.count(),2)
      const hosts=await photos.evaluateAll(nodes=>nodes.map(a=>new URL(a.href).hostname).sort())
      assert.deepEqual(hosts,['rwcarpenterrealty.co.nz','www.oneroof.co.nz'])
      assert(!assets.some(t=>hosts.includes(new URL(t).hostname)))
      if(phone)await page.locator('#expand').tap()
      await capture(phone?'angled-phone':'angled')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      for(const [id,where,street,pattern] of [
        [-886342453,'-4190,-27715','13',/5 walls · 7 windows/],
        [-1106772409,'-4232,-27707','16',/4 walls · 3 windows/],
        [-1106772411,'-4226,-27690','18',/3 walls · 3 windows/]
      ]){
        views.search='here='+where+'&id='+id+'&layer=street&scale=12'
        await page.goto(views.href)
        await ready()
        await record.locator('.source-photos').waitFor({state:'attached'})
        assert.match(await record.textContent(),pattern)
        if(street==='18')assert.match(await record.textContent(),/partly hidden/)
        assert.doesNotMatch(await record.textContent(),/neighbouring listing/)
        assert.equal(await photos.count(),1)
        assert(new URL(await photos.first().getAttribute('href')).pathname.includes('/'+street+'-couldrey-crescent/'))
        if(phone)await page.locator('#expand').tap()
        await capture('front-'+street+(phone?'-phone':''))
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      }
      assert(!assets.some(t=>hosts.includes(new URL(t).hostname)))
      views.search='here=-4195,-27732&id=-886342454&layer=street&scale=11'
      await page.goto(views.href)
      await ready()
      await record.locator('.source-photos').waitFor({state:'attached'})
      assert.match(await record.textContent(),/2 walls · 2 windows/)
      assert.match(await record.textContent(),/neighbouring listing/)
      assert.equal(await photos.count(),2)
      views.search='here=3518.53,-58617.4&id=3859444&layer=outline&scale=12'
      await page.goto(views.href)
      await ready()
      assert.match(await record.textContent(),/160 cm west · 30 cm north/)
      assert.match(await record.textContent(),/dashed line/)
      assert.doesNotMatch(await record.textContent(),/differ in shape/)
      if(phone)await page.locator('#expand').tap()
      await capture(phone?'translated-phone':'translated')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      views.search='here=-8955,6388&id=3702140&layer=street&scale=11'
      await page.goto(views.href)
      await ready()
      assert.match(await record.textContent(),/Mapped finish/)
      assert.match(await record.textContent(),/White/)
      assert.equal(await record.locator('.rows a').first().getAttribute('href'),'https://www.openstreetmap.org/way/339920403')
      assert.equal(await photos.count(),0)
      if(phone)await page.locator('#expand').tap()
      await capture(phone?'tag-phone':'tag')
      views.search='here=-1970,1179&id=3965685&layer=street&scale=11'
      await page.goto(views.href)
      await ready()
      await record.locator('.source-photos').waitFor({state:'attached'})
      assert.match(await record.textContent(),/3 walls · 7 windows/)
      assert.match(await summary.textContent(),/Engineer/)
      if(phone)await page.locator('#expand').tap()
      await capture(phone?'cottage-phone':'cottage')
      for(const [location,id,source,spans,label] of [
        ['-234,190',-948842806,'HMOA · David Straight','1 wall · 8 windows','rose'],
        ['-8598,-1436',3744280,'KartaView 3590517 · frames 442, 439','3 walls · 3 windows','raked'],
        ['-8586.322,-1582.144',3744717,'KartaView 3590517 · frames 118, 119, 120','2 open sides','shelter']
      ]){
        views.search='here='+location+'&id='+id+'&layer=street&scale=11'
        await page.goto(views.href)
        await ready()
        await record.locator('.source-photos').waitFor({state:'attached'})
        const text=await record.textContent()
        assert(text.includes(source)&&text.includes(spans),text)
        if(label==='shelter'){
          assert.match(text,/Blue lines join the visible corner posts/)
          assert.doesNotMatch(text,/No photos|0 windows|0 walls/)
        }
        if(label==='rose'){
          assert.match(text,/Highest tier20\.5/)
          assert.match(text,/Main outline15\.9 m/)
        }
        assert.equal(await record.locator('.source-photos a').count(),0)
        if(phone)await page.locator('#expand').tap()
        await capture(label+(phone?'-phone':''))
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      }
      for(const [location,id,caption,reading,label] of [
        ['11218.5,10778',-173272698458,'2016–17 survey','-0.14 m','ground'],
        ['4331.05,-4578.4',3832354,'1938 as the start year','339460481','year']
      ]){
        views.search='here='+location+'&id='+id+'&layer=outline&scale=12'
        await page.goto(views.href)
        await ready()
        assert((await record.textContent()).includes(caption))
        assert((await record.textContent()).includes(reading))
        assert.equal(await record.locator('a[href*="kartaview.org"],a[href*="maps.apple.com"],a[href*="google.com/maps"]').count(),0)
        if(phone)await page.locator('#expand').tap()
        await capture(label+(phone?'-phone':''))
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      }
      assert.deepEqual(providers,[])
      assert.deepEqual(errors,[])
    }catch(e){
      console.error(errors,await page.locator('#summary').textContent().catch(()=>''));await capture('failed')
      throw e
    }finally{await page.close()}
  }
}finally{
  await browser?.close()
  if(server.listening)server.close()
}
