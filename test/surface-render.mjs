// Native module run with GROUND=1 node test/static.mjs. Measure the
// masks used by the fragment shader at walking and aerial resolutions.
import assert from 'node:assert/strict'
export async function groundChecks(page){
  const data=await page.evaluate(async()=>{
    const [{raster},{roadPage},{payload},{District}]=await Promise.all(
      ['paving','outlook-routes','archive','batch'].map(name=>import('./src/auckland/'+name+'.js')))
    const report=[]
    async function visit(pose){
      await pilot.visit({pose})
      return new District(region.world,Math.floor(pose[0]/120)*120,Math.floor(pose[1]/120)*120,120,1,1)
    }
    const lot=await visit([11419,15301,1.83,-.066])
    for(const [level,size] of [[0,1536],[1,576],[2,192]]){
      const b=new District(region.world,lot.ox,lot.oz,120,level,1)
      const {mask}=raster(b,size)
      let paint=0,bare=0
      for(let i=0;i<mask.length;i+=4){
        if(mask[i+2]<236||mask[i+1]<234||mask[i]>42)continue
        bare++
        paint+=Math.min(mask[i]/37,Math.max(0,(mask[i+1]-237)/16))
      }
      report.push({level,ink:Math.round(paint*(124/size)**2),tar:Math.round(bare*(124/size)**2)})
    }
    const n=1504,roads=roadPage(await payload('sheets/9_12'),n)
    let painted=0,tar=0
    for(let z=15274;z<15334;z+=.5)for(let x=11393;x<11453;x+=.5){
      const index=Math.floor((z-14400+2)*n/1204)*n+Math.floor((x-10800+2)*n/1204)
      const pixel=roads[index]
      if((pixel>>12)<11)continue
      tar++
      if((pixel>>8&15)>0)painted++
    }
    const city=await visit([667,-673,.966,-.314])
    const {mask}=raster(city,576)
    let strip=0,grass=0
    for(let z=-702;z<-678;z+=.5)for(let x=655;x<669;x+=.5){
      const k=(Math.floor((z-city.oz+2)*576/124)*576+Math.floor((x-city.ox+2)*576/124))*4
      if(mask[k+1]<69&&mask[k]<48)grass++
      strip++
    }
    await visit([-65.6,-563.7,-1.9,-.053])
    let count=0
    for(let x=-240;x<=360;x+=120)for(let z=-840;z<=-360;z+=120){
      const b=new District(region.world,x,z,120,2,1)
      const {mask}=raster(b,192)
      let ink=0
      for(let i=0;i<mask.length;i+=4)if(mask[i]>221)ink+=mask[i+2]
      if(ink>255)count++
    }
    return {report,painted,tar,strip,grass,count}
  })
  console.log('Street and car park masks',JSON.stringify(data))
  assert.ok(data.count>=18,'Street markings disappeared on medium-distance tiles')
  assert.ok(data.grass<data.strip*.013,'Green aisle in the Cook Street multipolygon')
  assert.ok(data.tar>10500&&data.painted>350,'Missing car park in the aerial atlas')
  for(const item of data.report){
    assert.ok(item.tar>3440&&item.ink>75,'Missing near or mid-distance line paint')
  }
  await vergeSeason(page)
}

// Compare the same sunlit berm and adjacent concrete on Prospect Terrace.
// Use the path as a neutral reference so daylight, exposure and grade may
// all change. Sample the displayed frame through the real ground shader.
async function vergeSeason(page){
  await page.evaluate(()=>pilot.visit({pose:[13502.9863,37872.7633,-2.717,-.552]}))
  await page.waitForFunction(()=>{
    const {ortho,outlook}=region.horizon
    return !ortho.running&&!ortho.queue.length&&outlook.enabled.value&&!outlook.pending.size&&!outlook.queue.length
  })
  const {width,height}=page.viewportSize()
  const colours=async(date,weather='clear')=>{
    await page.evaluate(({date,weather})=>{
      view.climate.set({date,weather,hours:14.05,immediate:true})
      view.draw(0)
    },{date,weather})
    await page.waitForFunction(d=>view.climate.date===d&&!view.climate.pending&&view.info.sample>=view.samples,date)
    const ratio=async x=>{
      const clip={x:Math.round(width*x),y:Math.round(height*.39),width:Math.round(width*.115),height:Math.round(height*.19)}
      const png=await page.screenshot({clip})
      return page.evaluate(async data=>{
        const image=await createImageBitmap(new Blob([Uint8Array.from(atob(data),s=>s.charCodeAt(0))],{type:'image/png'}))
        const {width,height}=image
        const g=new OffscreenCanvas(width,height).getContext('2d')
        g.drawImage(image,0,0)
        image.close()
        const pixels=g.getImageData(0,0,width,height).data
        let r=0,green=0,b=0
        for(let i=0;i<pixels.length;i+=4){r+=pixels[i];green+=pixels[i+1];b+=pixels[i+2]}
        return [r/green,b/green,green/(width*height)]
      },png.toString('base64'))
    }
    const verge=await ratio(.247),path=await ratio(.634)
    assert.equal(await page.evaluate(()=>view.renderer.getContext().getError()),0)
    assert(verge[2]>20&&path[2]>25,'Ground disappeared')
    return {red:verge[0]/path[0],blue:verge[1]/path[1]}
  }
  const winter=await colours('2027-07-15')
  const early=await colours('2027-12-20')
  const late=await colours('2027-02-15')
  const wet=await colours('2027-02-15','rain')
  console.log('Berm relative to pavement',JSON.stringify({winter,early,late,wet}))
  assert(late.red>winter.red+.082&&late.red>early.red+.011,'No summer drying cycle')
  assert([winter,early,late].every(v=>v.blue<.88),'Neutral paving on the grass verge')
}
