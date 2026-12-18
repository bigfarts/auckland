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
}
