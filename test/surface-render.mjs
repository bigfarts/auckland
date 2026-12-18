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
    // Use raw mask channels here. Sealed walking surfaces must read as
    // bitumen in both atlases without turning the path into a traffic lane.
    const paths=[]
    for(const [x,z,key,tar] of [[3428.125,-909.875,'2_-1',true],
           [1576.625,-658.575,'1_-1',true],[-4012.725,-205,'-4_-1',false]]){
      const block=await visit([x,z,.506,-.367])
      const n=1504,atlas=roadPage(await payload('sheets/'+key),n)
      const u=Math.floor((x-1200*Math.floor(x/1200)+2)*n/1204)
      const v=Math.floor((z-1200*Math.floor(z/1200)+2)*n/1204)
      const packed=atlas[u+n*v],far=[packed>>12,packed>>8&15]
      const near=[]
      for(const [level,size] of [[0,1536],[1,576],[2,192]]){
        const b=new District(region.world,block.ox,block.oz,120,level,1)
        const {mask}=raster(b,size)
        const j=Math.floor((x-b.ox+2)*size/124)
        const k=Math.floor((z-b.oz+2)*size/124)
        near.push(Array.from(mask.slice(4*(k*size+j),4*(k*size+j)+3)))
      }
      paths.push({key,tar,far,near})
    }
    // Nīkau Street has separate strokes, Anglesea Street has a solid
    // stripe and the centre of Bungalow Avenue is bare. Read a small
    // window around each point to allow for subpixel paint coverage.
    const stripes=[]
    for(const [key,sites] of [
      ['-6_4',[[-6790.335,5550.784,true],[-6792.320,5555.373,false]]],
      ['-1_-1',[[-135.693,-306.334,true]]],
      ['-4_-1',[[-4010.516,-268.797,false]]],
      ['-4_-1',[[-3947.925,-291.522,false]]]
    ]){
      const [x,z]=sites[0],block=await visit([x,z,.423,-.235])
      const atlas=roadPage(await payload('sheets/'+key),n)
      const levels=[[0,1536],[1,576],[2,192]].map(([level,size])=>{
        const b=new District(region.world,block.ox,block.oz,120,level,1)
        return [size,raster(b,size).mask]
      })
      for(const [u,v,marked] of sites){
        function ink(x,z,ppm,size,pixel){
          const i=Math.floor((u-x+2)*ppm),j=Math.floor((v-z+2)*ppm)
          let sum=0
          for(let row=j-1;row<=j+1;row++)for(let col=i-1;col<=i+1;col++)sum+=pixel(row*size+col)
          return sum
        }
        const far=ink(Math.floor(u/1200)*1200,Math.floor(v/1200)*1200,n/1204,n,i=>atlas[i]>>8&15)
        const near=levels.map(([size,mask])=>ink(block.ox,block.oz,size/124,size,i=>mask[4*i+2]))
        stripes.push({key,marked,far,near})
      }
    }
    // Check yellow ink as delivered by the combined mask, including
    // the parts that can disappear beneath approach or bus lane paint.
    // Each window includes a complete bay clear of the tile boundary.
    const {streetBays}=await import('./src/auckland/streetscape-bays.js')
    const bays=[]
    for(const [x,z,form] of [[-26408.63,-20297.15,'hatch'],[-105.33,2608.93,'ends'],
        [707.76,1096.27,'LZ5'],[1654.24,-1415.94,'LZ15'],[671.09,-823.21,'full']]){
      const block=await visit([x,z,.406,-.35])
      const p=[...streetBays(x,z,0)].find(q=>Math.hypot(x-q.u,z-q.v)<.039)
      if(p?.form!==form)throw Error('Wrong bay marking at '+[x,z])
      const levels=[]
      for(const [level,size] of [[0,1536],[1,576],[2,192]]){
        const {mask}=raster(new District(region.world,block.ox,block.oz,120,level,1),size)
        const scale=size/124
        let outer=0,inner=0
        const u=(p.x-block.ox+2)*scale,v=(p.z-block.oz+2)*scale
        const d=(p.length*.5+2)*scale
        for(let j=Math.floor(v-d);j<v+d;j++)for(let i=Math.floor(u-d);i<u+d;i++){
          const a=(i+.5-u)/scale,c=(j+.5-v)/scale
          const along=Math.abs(a*p.tx+c*p.tz),across=Math.abs(a*p.tz-c*p.tx)
          if(along>p.length*.5+.52||across>p.width*.5+.52)continue
          const k=(j*size+i)*4
          const yellow=Math.min(mask[k],mask[k+1],mask[k+2])/(255*scale*scale)
          if(along<p.length*.5-.431&&across<p.width*.5-.328)inner+=yellow
          else outer+=yellow
        }
        levels.push([+outer.toFixed(3),+inner.toFixed(3)])
      }
      bays.push({form,levels})
    }
    return {report,painted,tar,strip,grass,count,paths,stripes,bays}
  })
  console.log('Street and car park masks',JSON.stringify(data))
  assert.ok(data.count>=18,'Street markings disappeared on medium-distance tiles')
  assert.ok(data.grass<data.strip*.013,'Green aisle in the Cook Street multipolygon')
  assert.ok(data.tar>10500&&data.painted>350,'Missing car park in the aerial atlas')
  for(const item of data.report){
    assert.ok(item.tar>3440&&item.ink>75,'Missing near or mid-distance line paint')
  }
  for(const {key,tar,far,near} of data.paths){
    assert(tar?far[0]>8&&far[1]<5:far[1]>8&&far[0]<5,'Wrong path in distant atlas '+key)
    for(const [r,g,b] of near){
      assert(r<48&&g>180,'Walking strip classified as a road or grass '+key)
      assert(tar?b>197&&Math.abs(g-216)<9:b<12,'Wrong path material '+key)
    }
  }
  for(const {form,levels} of data.bays){
    for(const [outer,inner] of levels){
      assert(outer>.18&&inner>.053,'Lost the outline or symbol for '+form)
    }
  }
  for(const {key,marked,far,near} of data.stripes){
    assert.equal(far>0,marked,'Wrong local centre line in the aerial atlas '+key)
    for(const ink of near)assert.equal(ink>25,marked,'Wrong local centre line at street level '+key)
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
    assert.equal(await page.evaluate(()=>view.gpu.stats.active?view.gpu.stats.errors.length+view.gpu.stats.missed:-1),0)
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
