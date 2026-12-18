import * as T from '../../vendor/three/three.module.js'
import {asset} from '../materials.js'
import {loadImage} from '../asset-load.js'
import {offices} from './architecture-offices.js'
import {displays} from './architecture-displays.js'
import {shopStock} from './architecture-shop-stock.js'
import {roomDisplays} from './architecture-window-stock.js'
import {dining} from './architecture-dining.js'
import {stockSize,columns,rows} from './architecture-stock-layout.js'

// Optional in older, previously cached releases. The same URL resolver
// reads the embedded WebP in the standalone viewer without a network hop.
export async function homeFurnishings(){
  const file='detail/room-furnishings.webp'
  if(globalThis.location?.protocol==='file:'&&!(file in (window.localAssets||{})))return null
  let timer
  try{
    // Leave time for the shared loader's single retry. A stalled
    // optional image must not hold up the rest of the street.
    const image=await Promise.race([
      loadImage(new T.ImageLoader(),asset(file)),
      new Promise(resolve=>{timer=setTimeout(()=>resolve(null),4200)})
    ])
    return image?.naturalWidth&&[5,10].includes(2*image.naturalHeight/image.naturalWidth)?image:null
  }catch{return null}
  finally{clearTimeout(timer)}
}

// Use the stable 512 by 256 drawing coordinates for both the ray bake
// and the fallback cells. Populate last so the seeded layout of nearby
// retailers does not change with the optional asset.
function shelfLayers(c,source,width){
  const w=source?.naturalWidth,h=.5*w
  const layers=[
    [1,51.5,104,['PANTRY','CHILLED','DRINKS','GROCERY','CHILLED']],
    [7,51.5,104,['HEALTH','HAIR CARE','SKIN CARE','VITAMINS','WELLBEING']],
    [26,22,73,['Apples','Oranges','Pears','Avocados','Lemons','Pumpkin','Squash']],
    [27],
    [20,42.5,102,['PAINT','TOOLS','FIXINGS','FITTINGS','HAND TOOLS']]
  ]
  for(const [k,[tile,y,span,labels]] of layers.entries()){
    c.save()
    c.translate((tile%columns)*width,Math.floor(tile/columns)*width*.5)
    c.scale(width/512,width/512)
    const supplied=w&&source.naturalHeight>=10*h
    if(supplied){
      c.clearRect(0,0,512,256)
      c.drawImage(source,0,(5+k)*h,w,h,0,0,512,256)
    }
    if(labels){
      const produce=tile===26
      c.textAlign='center'
      c.textBaseline='middle'
      c.font=produce?'italic bold 14px sans-serif':'bold 9px sans-serif'
      for(let j=0;j<labels.length;j++){
        const x=(j+.5)*span
        if(produce){
          c.fillStyle='#242923'
          c.fillRect(x-35,y-13,70,26)
          c.strokeStyle='#737467'
          c.lineWidth=1
          c.strokeRect(x-33.5,y-11.5,67,23)
        }else if(!supplied){
          c.fillStyle=tile===7?'#3b765b':'#303536'
          c.fillRect(x-span*.5+1,y-6,span-2,12)
        }
        c.fillStyle='#f4f2e8'
        c.fillText(labels[j],x,y,span*.849)
      }
    }
    c.restore()
  }
}

// Separate layers of fittings in each parallax room. The decoded image
// is copied onto the shared canvas, never uploaded as a second texture.
export function inventories(quality=0,home=null){
  const canvas=document.createElement('canvas')
  const width=stockSize(quality)
  canvas.width=width*columns
  canvas.height=width*rows*.5
  const c=canvas.getContext('2d')
  let seed=18729
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=p=>p[Math.floor(random()*p.length)]
  const rect=(x,y,w,h,col)=>{
    c.fillStyle=col
    c.fillRect(x,y,w,h)
  }
  const disc=(x,y,w,h,col)=>{
    c.fillStyle=col
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,Math.PI*2)
    c.fill()
  }
  const fade=(x,y,w,h,col,end)=>{
    const g=c.createLinearGradient(x,y,x,y+h)
    g.addColorStop(0,col)
    g.addColorStop(1,end)
    rect(x,y,w,h,g)
  }
  const goods=['#b98155','#c6a655','#c1beba','#83574a','#ae5e4f','#295053','#59322c','#35525a','#948b75','#847875','#e3cea2']
  const fabric=['#343230','#56453f','#594745','#bbada3','#aeb8ac','#932f25','#2c393c','#1f2529','#a1896e']
  function stock(x,y,w,n,unit,palette){
    const h=n*unit
    rect(x-2,y-2,w+4,h+5,'#251e1a')
    for(let j=0;j<n;j++){
      const b=y+unit*(j+1)
      let a=x+1
      while(a<x+w-4){
        const dx=2+random()*6,dy=unit*(.53+random()*.41)
        const col=pick(palette)
        rect(a,b-dy,dx,dy,col)
        rect(a,b-dy,.5,dy,'#fbf1d654')
        rect(a+.3,b-dy*.73,dx-.4,dy*.25,random()<.5?'#fffbd262':'#1410128e')
        a+=dx+.38
      }
      fade(x,b-unit,w,unit*.52,'#110e0dbe','#110e0d00')
      rect(x,b-1,w,1.6,'#93816d')
      rect(x,b+.6,w,.8,'#29211e')
    }
  }
  function clothing(x,y,w){
    rect(x,y,w,1.5,'#2f302e')
    for(let i=0;i<2;i++)rect(x+i*w,y,1.3,80,'#372b24')
    for(let a=x+5;a<x+w-5;a+=6+random()*7){
      const h=38+random()*27
      rect(a-.5,y,1,9,'#7c7368')
      c.fillStyle=pick(fabric)
      c.beginPath()
      c.moveTo(a-9,y+13)
      c.lineTo(a+1,y+7)
      c.lineTo(a+9,y+14)
      c.lineTo(a+11,y+h)
      c.lineTo(a-6,y+h-2)
      c.fill()
      rect(a-5,y+16,1.4,h-20,'#17111342')
      rect(a-2,y+17,1.7,h-23,'#f7d8b320')
    }
  }
  function instruments(x,y){
    const colour=pick(['#ac7241','#cf9553','#4d3120','#8e3d29','#35302b','#baa782'])
    c.save()
    c.translate(x,y)
    c.rotate((random()-.5)*.28)
    disc(0,0,12,12,colour)
    disc(0,-14,9,10,colour)
    disc(0,-9,4,4,'#1a1817')
    rect(-2,-55,4,43,'#38251f')
    rect(-2.4,-62,4.8,9,'#895533')
    rect(-.8,-57,1,56,'#ffddbc80')
    rect(-5,-1,10,2,'#261a15')
    c.restore()
  }
  function speaker(x,y,w,h){
    fade(x,y,w,h,'#292a2c','#181818')
    rect(x+2,y+2,w-4,h-4,'#353535')
    for(let i=0;i<2;i++){
      const u=x+w*.5,v=y+h*(i?.719:.293)
      disc(u,v,w*.339,w*.339,'#161719')
      disc(u,v,w*.236,w*.236,'#303030')
      disc(u,v,w*.11,w*.11,'#171719')
    }
    rect(x+w*.777,y+3,w*.104,1.4,'#c3b394')
  }
  function keyboard(x,y,w){
    rect(x,y,w,13,'#1e2023')
    rect(x+3,y+4,w-6,8,'#d6d0bd')
    const pitch=(w-6)/27
    for(let j=1;j<27;j++){
      const u=x+3+j*pitch
      rect(u,y+4,.52,8,'#2b2b30')
      if(j%7!==3&&j%7!==0)rect(u-pitch*.24,y+3,pitch*.569,6,'#1c1d23')
    }
    rect(x+w*.41,y+1,w*.18,1.24,'#789998')
  }
  function cabinet(x,y,w,h){
    fade(x,y,w,h,'#322c24','#686052')
    for(let j=0;j<3;j++){
      const top=y+3+j*h*.305
      rect(x+1,top,w-3,1.9,'#aca18c')
      for(let k=0;k<6;k++){
        const center=x+11+(w-20)*k/5
        disc(center,top+12,8,2,'#dfd2b7')
        disc(center,top+10,6,3,pick(['#a47442','#c5a685','#d6ad69','#7a4927']))
      }
    }
    rect(x+2,y+1,2,h-2,'#fbfbcc36')
    rect(x+w*.54,y+2,11,h-4,'#f1e4cb19')
  }
  function counter(x,z,w,h){
    fade(x,z,w,h,'#463227','#9b7251')
    for(let k=2;k<w;k+=6)rect(x+k,z,1,h,'#1f141265')
    rect(x-3,z-5,w+6,5,'#c7b897')
    rect(x+16,z-12,12,8,'#d4c19f')
    rect(x+w*.63,z-19,3,16,'#231f1d')
    rect(x+w*.63-9,z-23,18,12,'#24221e')
  }
  function plant(x,y){
    rect(x-7,y-18,14,18,'#796b56')
    for(let i=0;i<24;i++){
      c.save()
      c.translate(x,y-18)
      c.rotate((random()-.5)*2.1)
      const h=11+random()*32
      disc(0,-h*.5,2.6,h*.54,pick(['#3d5034','#587146','#465237','#29432a','#243026']))
      c.restore()
    }
  }
  function classroom(foreground){
    const blue=['#335577','#40677f','#465680','#28444a']
    if(!foreground){
      fade(0,0,512,256,'#88867d','#d6d4c1')
      fade(0,195,512,61,'#323640','#515258')
      rect(0,198,512,5,'#353533')
      for(let x=7;x<503;x+=126)rect(x,13,81,3,'#fdfcda')
      rect(146,46,221,113,'#474e51')
      rect(149,49,215,106,'#d2d8d7')
      rect(153,51,1,103,'#9ba59d')
      for(let k=0;k<2;k++)for(let j=0;j<6;j++){
        const u=161+k*98
        const v=61+j*11
        rect(u,v,31+random()*54,1.2,k?'#6d767c':'#719386')
      }
      rect(149,157,217,3,'#b1b4ae')
      for(let k=0;k<4;k++)rect(278+15*k,155,12,2,pick(goods))
      for(let x of [6,376]){
        rect(x,55,129,71,'#6f5545')
        rect(x+2,57,125,67,'#83624e')
        for(let i=0;i<5;i++){
          const left=x+6+i*24,up=63+random()*16
          rect(left,up,20,33,pick(['#ccb993','#dbd6bd','#c7c0a1','#96a1a8']))
          for(let j=0;j<5;j++)disc(left+4+random()*13,up+6+random()*20,3.5,3,pick(goods))
          rect(left+9,up-1,3,2,'#993428')
        }
        stock(x,144,128,3,19,fabric)
      }
      disc(387,31,12,12,'#373939')
      disc(387,31,10.6,10.6,'#d3d1bc')
      rect(387,22,1,9,'#47413c')
      rect(387,31,6,1,'#524f46')
      fade(0,0,512,46,'#14111283','#12151600')
    }
    for(let j=0;j<(foreground?1:2);j++){
      const step=foreground?139:94
      for(let i=0;i<(foreground?3:5);i++){
        const x=(foreground?48:9)+i*step+random()*14
        const y=(foreground?189:173)+j*23+random()*4
        const wide=step*.79
        const tone=pick(blue)
        rect(x,y,wide,5,'#bda581')
        rect(x+3,y+5,3,38,'#4b4f50')
        rect(x+wide-6,y+5,3,38,'#41494b')
        rect(x+wide*.518,y-8,wide*.211,5,pick(goods))
        rect(x+wide*.51,y-3,wide*.241,3,'#d9d4c2')
        const u=x+13
        rect(u,y-13,30,17,tone)
        rect(u+2,y-2,4,47,'#30393b')
        rect(u+25,y-2,4,46,'#3d474a')
        rect(u,y+21,33,4,tone)
        rect(u+4,y-9,21,2,'#101d22')
      }
    }
  }
  function warehouse(foreground){
    if(foreground){
      for(let i=0;i<7;i++){
        const x=i*77
        rect(x,0,5,256,'#35383c')
        rect(x+5,0,2,256,'#585e60')
      }
      rect(0,95,512,13,'#343138')
      return
    }
    fade(0,0,512,256,'#313537','#181b1e')
    for(let x=0;x<508;x+=62){
      rect(x,0,6,256,'#616565')
      for(let i=0;i<6;i++)rect(x+8+i*9,0,3,256,'#424647')
    }
    for(let y of [36,174])rect(0,y,512,18,'#3d3f40')
    for(let i=0;i<3;i++)rect(i*186+34,22,88,8,'#c8c4a8')
  }
  const office=offices({rect,disc,fade,pick,random,plant,counter,stock})
  const shop=shopStock({c,rect,disc,fade,pick,random})
  const speciality=displays({c,rect,disc,fade,pick,random,goods,stock,lamps:shop.pendants,plant,cabinet,counter})
  const rooms=roomDisplays({c,rect,disc,fade,pick,random,goods,plant})
  const serving=dining({c,rect,disc,fade,pick,random,plant})
  for(let i=0;i<columns*rows;i++){
    const s=i%8,back=i<8
    c.save()
    c.translate((i%columns)*width,Math.floor(i/columns)*width*.5)
    c.scale(width/512,width/512)
    c.beginPath()
    c.rect(0,0,512,256)
    c.clip()
    if(i>=55){
      if(home){
        const w=home.naturalWidth,h=w/2
        c.drawImage(home,0,(i-55)*h,w,h,0,0,512,256)
      }else if(i<58){
        // Unfurnished rooms for a missing or corrupt optional image.
        fade(0,0,512,256,'#bab4a8','#e0dbcf')
        rect(0,244,512,12,'#d2cdbf')
        rect(362,49,93,207,'#7d766c')
        rect(369,54,84,202,'#ece7dc')
        rect(376,65,68,76,'#cdc6b8')
        rect(376,160,68,84,'#cfc8bb')
        disc(375,154,3,3,'#705b41')
      }
    }
    else if(i>=50)serving(i-50)
    else if(i>=32)rooms(Math.floor((i-32)*.5),!!(i%2))
    else if(i>=20)speciality(Math.floor((i-20)*.5),!!(i%2))
    else if(i>=18)warehouse(i===19)
    else if(i>=16)classroom(i===17)
    else if(back){
      fade(0,0,512,256,s===5?'#525354':'#251f1a',s===5?'#b9b5ae':'#886754')
      rect(0,203,512,56,'#221e1c')
      for(let k=0;k<6;k++)rect(13+k*99,25,56,2,s===5?'#e4e8dd':'#ffdfb4')
      if(s===1||s===7){
        for(let k=0;k<5;k++){
          if(k===1||k===4){
            rect(k*104+8,55,88,144,'#3a3734')
            for(let d=0;d<2;d++)shop.shelf(k*104+13+d*42,63,36,6,22,s===1?'cold':'clinic')
            rect(k*104+9,55,86,3,'#ede2c9')
            rect(k*104+26,57,9,144,'#f2eee22c')
          }else shop.shelf(k*104,k%3?82:66,102,k%3?5:6,22,s===1?'dairy':'clinic')
        }
        if(s===7)counter(152,157,159,58)
      }else if(s===2||s===3){
        shop.eatery(s===3,counter)
      }else if(s===4){
        for(let k=0;k<4;k++)clothing(k*125+23,104,113)
      }else if(s===6){
        for(let j=0;j<2;j++)for(let k=0;k<7;k++)instruments(k*34+143,103+j*78)
        for(let k=0;k<4;k++)keyboard(9,65+k*36,109)
        for(let j=0;j<2;j++)for(let k=0;k<2;k++)speaker(385+k*51,56+j*71,49,69)
        for(let j=0;j<3;j++)rect(118+j*91,46,1,145,'#5c4635')
      }else office(s===5,false)
      fade(0,0,512,75,'#0c0e10a5','#15121100')
      fade(0,186,512,70,'#0c0e1000','#151211b5')
      if(s!==1&&s!==6&&s!==7){
        plant(47,207)
        if(s%3)plant(469,211)
      }
    }else{
      if(s===1||s===7){
        rect(16,221,106,34,'#37302a')
        rect(369,233,118,21,'#37302a')
        shop.shelf(16,112,106,5,23,s===7?'clinic':'dairy')
        shop.shelf(369,131,118,4,26,s===7?'clinic':'cold')
      }else if(s===2||s===3){
        shop.pendants(s===2?3:2)
        if(s===2){
          fade(54,206,137,46,'#724c2e','#36251d')
          shop.pastryCase(54,127,137,83)
        }
        c.translate(0,18)
        for(const x of s===2?[308]:[48,315]){
          rect(x,172,103,5,'#69452c')
          rect(x+46,177,9,57,'#46392e')
          disc(x+50,231,22,3,'#29211d')
          for(let k=0;k<2;k++){
            const left=x-12+77*k
            rect(left,194,34,4,'#765745')
            rect(left+k*28,148,5,78,'#523a2d')
            rect(left+31-k*28,195,4,36,'#624837')
          }
        }
      }else if(s===4){
        for(const x of [61,326]){
          rect(x-6,247,144,6,'#312a27')
          for(const v of [x,x+(x===61?121:131)])rect(v,137,2,114,'#423123')
        }
        clothing(61,116,121)
        clothing(326,111,131)
      }else if(s===6){
        rect(67,222,393,29,'#392f2b')
        for(const x of [92,123,355,387,418])instruments(x,192)
        speaker(171,151,46,73)
        speaker(241,164,39,60)
        keyboard(259,141,99)
        rect(269,153,5,69,'#363031')
        rect(339,153,5,69,'#363031')
      }else office(s===5,true)
    }
    c.restore()
  }
  shelfLayers(c,home,width)
  const atlas=new T.CanvasTexture(canvas)
  atlas.colorSpace=T.SRGBColorSpace
  atlas.anisotropy=4
  return atlas
}
