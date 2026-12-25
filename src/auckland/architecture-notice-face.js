// A small, illustrative pinboard. Render an abstract print pattern
// at sheet scale without inventing timetables, personal names or dates.
import {jitterSeed} from './world-math.js'

export function noticeFace(ctx,{role,seed},width,height){
  const rnd=jitterSeed(seed)
  const colour=list=>list[Math.floor(rnd(0,list.length))]
  function fill(x,y,w,h,c){
    ctx.fillStyle=c
    ctx.fillRect(x,y,w,h)
  }
  function disk(x,y,r,c){
    ctx.fillStyle=c
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }
  function sheet(x,y,w,h,tone,type){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(rnd(-.051,.043))
    fill(-2,4,w+6,h+3,'#17181169')
    fill(0,0,w,h,tone)
    fill(2,2,w-4,2,'#fffdf8ae')
    const ink=colour(['#345f72','#8d4e48','#486354','#3d4d63'])
    const margin=w*.072
    let high=h*.092
    if(type==='junior'){
      fill(margin,high,w-2*margin,h*.46,'#99bfcc')
      disk(w*.71,h*.195,w*.082,'#eac066')
      fill(margin,h*.409,w-2*margin,h*.14,'#749c75')
      for(let i=0;i<3;i++){
        const u=w*(.22+i*.227)
        fill(u-7,h*.284,13,h*.181,'#936b58')
        disk(u,h*(i===1?.27:.339),w*.123,i===1?'#507765':'#718956')
      }
      high=h*.586
    }else if(type==='hall'){
      fill(margin,high,w-2*margin,h*.32,ink)
      disk(w*.52,h*.25,w*.155,'#dedfd6')
      disk(w*.52,h*.25,w*.143,ink)
      fill(margin,h*.249,w-2*margin,2,'#dedfd6')
      high=h*.458
    }
    fill(margin,high,w*rnd(.43,.79),h*.038,ink)
    high+=h*.083
    if(type==='school'){
      for(let k=0;k<6;k++){
        fill(margin,high,w-2*margin,h*.049,k%2?'#6f777c1e':'#4b6c8651')
        for(let i=0;i<4;i++)fill(margin+w*.021+i*w*.217,high+h*.018,w*rnd(.074,.154),3,'#555850aa')
        high+=h*.052
      }
      high+=h*.044
    }
    for(;high<h*.937;high+=10){
      const end=w*rnd(.733,.95)
      for(let u=margin;u<end-4;){
        const size=Math.min(rnd(9,38),end-u)
        fill(u,high,size,3.4,'#4b4f50a8')
        u+=size+6
      }
      if(rnd()<.16)high+=7
    }
    disk(w*.509,17,6,'#22282755')
    disk(w*.5,14,6,colour(['#9b4945','#365978','#d7ccad','#534e40']))
    disk(w*.493,12,2,'#f6f2e8')
    ctx.restore()
  }
  ctx.scale(width/872,height/542)
  fill(0,0,872,542,colour(['#485653','#42535d','#706052','#685849']))
  for(let i=0;i<165;i++)fill(rnd(0,860),rnd(0,534),rnd(2,7),3,'#ddd3bd21')
  const stock=['#dcd9c9','#ebeadf','#d9dfdb','#c9d8db']
  const hero=seed%3
  for(let i=0;i<3;i++){
    const x=40+i*264+rnd(-9,9)
    const feature=i===hero,w=feature?241:rnd(185,222)
    const y=rnd(34,94)
    sheet(x,y,w,w*1.414,colour(stock),feature?role:'copy')
    if(!feature){
      const left=x+rnd(21,72)
      sheet(left,366+rnd(-9,26),rnd(144,183),101,colour(['#c8d2c0','#d6c18a','#e6e2d9']),'copy')
    }
  }
  // A slight blue cast under the cover and the reveal of its upper rail.
  fill(0,0,872,542,'#aac2da11')
  fill(0,0,872,15,'#10181f49')
  fill(0,15,872,14,'#10181f24')
}
