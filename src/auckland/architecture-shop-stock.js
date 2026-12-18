// Artwork for the retail room atlas. All dimensions use a 512×256 tile
// before the shared downsample. Adjacent products follow the same facing
// and label run. A partly stocked shelf leaves the metal channel visible.
const drinks=['#683729','#782522','#4e713d','#46756d','#293e78','#618b97',
  '#b58324','#9e642c','#1f3735','#508445','#8e3829','#8e9388']
const dry=['#a2392f','#c9963e','#dac455','#8f4429','#517456','#8aa45a',
  '#577480','#356866','#4263a0','#6f444e','#d68644','#ede3c0','#af352a']
const cold=['#d6d9d4','#b7d5d4','#6386b0','#777d94','#faf0df','#3b7490','#809460']
const label=['#e9e7c9','#d5a637','#e9dbbd','#e0ecdd','#d65e39','#dfbd9d','#b63c34']

export function shopStock({c,rect,disc,fade,pick,random}){
  function item(x,y,w,h,tone,ink,shape){
    const t=y-h
    if(shape===0){
      // Coloured PET bottle, narrow throat and screw cap.
      const neck=x+w*.31
      rect(neck,t+1,w*.38,h*.3,tone)
      disc(x+w*.5,t+h*.303,w*.493,h*.164,tone)
      rect(x,t+h*.302,w,h*.689,tone)
      rect(neck-.3,t,w*.443,1.682,ink)
      rect(x,t+h*.462,w,h*.35,ink)
      rect(x+w*.139,t+h*.534,w*.71,h*.119,tone)
      rect(x+w*.721,t+h*.29,w*.151,h*.69,'#14151470')
      rect(x+w*.22,t+h*.226,w*.16,h*.637,'#ebf8ee67')
      return
    }
    if(shape===1){
      // Carton with a folded top.
      rect(x,t+1,w,h-1,tone)
      rect(x,t,w,.833,'#e6ded28d')
      rect(x,t+1,w,1.529,'#18191940')
      rect(x+.276,t+h*.279,w-.612,h*.194,ink)
      rect(x+.661,t+h*.532,w*.56,h*.082,'#eae1c688')
      rect(x+w*.78,t+1,w*.22,h-1,'#1915156b')
      return
    }
    if(shape===2){
      rect(x,t,w,h,tone)
      disc(x+w*.49,t,w*.5,.677,'#d0c6aa')
      rect(x,t+h*.247,w,h*.558,ink)
      rect(x+w*.29,t+h*.415,w*.45,h*.222,tone)
      rect(x+.676,t,w*.187,h,'#fcfff48a')
      rect(x+w*.742,t,w*.25,h,'#19151761')
      return
    }
    // Soft package, crimped foil edges and an off-centre badge.
    rect(x,t,w,h,tone)
    rect(x+.173,t+.889,w-.3,.674,'#e5dbcb6e')
    disc(x+w*.48,t+h*.37,w*.424,h*.173,ink)
    disc(x+w*.358,t+h*.694,w*.197,h*.095,'#fff1af66')
    rect(x+w*.792,t+.122,w*.168,h,'#29202561')
    rect(x+w*.154,t+.899,w*.103,h*.768,'#ffd2a45f')
  }

  function shelf(x,y,w,n,step,mode='dairy'){
    const fridge=mode==='cold',bar=mode==='bar',clinic=mode==='clinic'
    const h=n*step
    rect(x-1.5,y-2,w+3,h+4,fridge?'#253339':'#23221f')
    for(let i=0;i<n;i++){
      const base=y+step*(i+1)
      const shape=bar?0:clinic?1:fridge?i%2:i%3===1?3:i===n-1?0:random()<.51?2:1
      const colours=bar||shape===0?drinks:fridge||clinic?cold:dry
      const side=fridge?'#73858a':'#595143'
      fade(x,base-step,w,step,side,fridge?'#313735':'#302c26')
      let k=x+.783
      while(k<x+w-2.678){
        const ht=step*(shape===2?.387+.254*random():.658+.269*random())
        const size=Math.max(3.053,Math.min(10.1,ht*(shape===0?.253:shape===3?.755:shape===2?.61:.467)))
        const ink=pick(label),tone=pick(colours)
        const repeat=1+Math.floor(random()*3.827)
        let j=0
        for(;j<repeat&&k<x+w-size*.833;j++){
          const width=Math.min(size,x+w-k-.02)
          const high=ht*(.951+random()*.059)
          item(k,base-1.137,width,high,tone,ink,shape)
          k+=size+.419
        }
        if(random()<.176)k+=.545*size
        k+=.703
      }
      fade(x,base-step,w,step*.693,fridge?'#0b1c2641':'#130d0ba9','#17141000')
      rect(x,base-1.8,w,1.11,'#120e115d')
      rect(x,base-.878,w,2.228,fridge?'#9ba6a2':'#8a7c69')
      rect(x,base-.818,w,.454,fridge?'#dce8e8':'#b8b0a0')
      rect(x,base+1.334,w,.867,fridge?'#17212b':'#26221e')
      if(!bar){
        const pitch=13.58+random()*6.81
        for(let j=x+3;j<x+w-5;j+=pitch){
          rect(j,base-.448,4.582,1.739,random()<.32?'#e0bd54':'#d2ccb6')
          rect(j+1.991,base+.024,1.799,.731,'#3a312b')
        }
      }
    }
    for(const u of [x,x+w-.863])rect(u,y,.973,h,'#26231fb0')
    if(fridge){
      fade(x,y,w,6.411,'#c6eafca5','#d1f1fa00')
      rect(x+1.739,y,1.13,h,'#a2dcf685')
      rect(x+3.75,y,w*.27,h,'#a9c5d829')
      rect(x+w*.77,y,w*.06,h,'#d4f0ff18')
    }
  }

  function pendants(n=3){
    for(let i=0;i<n;i++){
      const x=(i+.379)*512/n
      const low=41+random()*25
      const tone=pick(['#262421','#292928','#574b3a'])
      rect(x-.62,0,1.248,low,'#201e1b')
      rect(x-2.7,low-9,5.4,6.1,tone)
      disc(x,low-3,7.8,4.73,tone)
      rect(x-7.797,low-3,15.59,3.21,tone)
      disc(x,low,7.8,1.638,'#ddd2ae')
      disc(x,low+.33,6.671,1.094,'#fff6d7')
      rect(x-4.7,low-5.217,1.412,4.103,'#eddfc02c')
      const g=c.createRadialGradient(x,low+.671,1.1,x,low+.671,13.742)
      g.addColorStop(0,'#ffe8b047')
      g.addColorStop(.51,'#ffda7613')
      g.addColorStop(1,'#f9bf6300')
      rect(x-15,low-14,30,30,g)
    }
  }

  function pastry(x,y,variant){
    disc(x,y-1,7.817,1.977,'#e4d9bf')
    if(variant===0){
      rect(x-5.7,y-6,11.4,4.718,'#ba7242')
      rect(x-5.7,y-8,11.4,2.728,'#e9d4b0')
      rect(x-5.7,y-4.577,11.4,1.17,'#512e24')
      disc(x+1.551,y-8.618,1.768,1.484,'#9c3b2e')
    }else if(variant===1){
      for(const u of [-3,2.842]){
        rect(x+u-2,y-5.01,4.637,3.709,'#7d4b34')
        disc(x+u,y-5.062,3.462,2.644,'#b98341')
        disc(x+u-.381,y-6.268,1.849,.787,'#f7cd87')
      }
    }else{
      disc(x,y-3.594,5.796,2.851,'#c46836')
      disc(x,y-4.704,5.744,2.517,'#e6a453')
      disc(x-.659,y-5.596,3.481,.887,'#f7de97')
    }
  }

  function pastryCase(x,y,w,h){
    fade(x,y,w,h,'#161b1c','#3a3331')
    for(let i=0;i<3;i++){
      const top=y+5+i*h*.305
      const b=top+h*.252
      fade(x+2,top,w-4,h*.173,'#bcac8989','#73705d01')
      rect(x+1,top,w-2,1.615,'#d4caa9')
      rect(x+4,top+1,w-8,.889,'#fff1d6')
      rect(x+1,b,w-2,1.79,'#7a7567')
      const count=i===0?5:6
      for(let j=0;j<count;j++){
        const u=x+(j+.5)*w/count
        pastry(u,b-1,(j+i*2)%3)
        if(!(j%2)){
          rect(u+2,b-4,6.281,4.544,'#f1e4c5')
          rect(u+2.842,b-3.174,4.3,1.128,'#806855')
        }
      }
    }
    for(const u of [x,x+w*.5,x+w-3]){
      rect(u,y,2.7,h,'#a3a39c')
      rect(u+.4,y,.655,h,'#f0e9dc')
    }
    rect(x+2,y+1,1.5,h-2,'#fbfbcc32')
    rect(x+w*.569,y+2,11,h-4,'#f1e4cb12')
    rect(x+w*.69,y+2,3,h-4,'#f4f9f122')
    rect(x+1,y+h-4,w-2,3,'#777269')
    rect(x-2,y-3,w+4,4,'#b0ada2')
    fade(x+3,y-9,w*.517,6,'#646357','#373b34')
    rect(x+.967,y-10,w*.541,1.92,'#b9b6a5')
  }

  function menu(x,y,w,h,ink){
    rect(x+1.811,y+3.168,w,h,'#17151682')
    rect(x,y,w,h,'#686052')
    rect(x+1.337,y+1.221,w-2.674,h-2.442,'#272927')
    rect(x+4,y+4.378,w*.389,2.038,ink)
    for(let j=0;j<8;j++){
      const t=y+9+j*4.379
      const a=(.174+.298*random())*w
      rect(x+3.9,t,a,1.157,'#ccc3ae')
      rect(x+9+a,t,w*.096,.821,'#b2a898')
      rect(x+w*.827,t,w*(j%2?.089:.104),1.031,'#d4cbb6')
    }
  }

  function espresso(x,y){
    fade(x,y-25,63,23,'#b8b9ae','#534f4b')
    rect(x-2,y-26,67,3,'#b3b4a7')
    rect(x+3,y-17,57,13,'#292726')
    rect(x+2,y-2,59,3,'#aaa79d')
    for(let k=0;k<3;k++){
      const a=x+7+k*16
      rect(a,y-23,9,4.6,'#4e504a')
      rect(a+1,y-22,5,2,'#bdcfb9')
      rect(a,y-17,10,3.783,'#8e9288')
      rect(a+1.438,y-14,16,1.536,'#51443b')
      rect(a+1.3,y-7,6,5,'#e0ded0')
      rect(a,y-8,8.153,1.891,'#f9ede3')
      for(let j=0;j<2;j++)rect(a+3,y-30-j*4.782,8.14,4.252,'#d8dbce')
    }
    rect(x+68,y-23,12,23,'#524f49')
    fade(x+67,y-35,14,13,'#79624b','#31251c')
    rect(x+66,y-36,16,1.5,'#191d19')
  }

  function eatery(food,counter){
    // Give independent dining rooms a different back wall rather than
    // mirroring the same coffee bar into every plate of a long window.
    if(food){
      rect(0,41,512,149,'#977d66')
      for(let i=0;i<9;i++){
        const y=44+i*11
        for(let j=0;j<22;j++){
          const x=24*j-(i%2)*12
          rect(x,y,23.26,10.25,pick(['#bcad94','#b8a690','#beaa92','#cab9a1']))
        }
      }
      for(let k=0;k<3;k++)menu(8+k*64,27,60,49,'#eec182')
      fade(216,18,176,49,'#827d75','#c1bbaf')
      rect(213,58,182,11,'#514942')
      rect(217,63,175,3,'#1e1c1b')
      rect(221,69,166,3,'#fde9bc')
      rect(227,92,144,6,'#48443f')
      for(let i=0;i<8;i++){
        const x=233+16.248*i
        for(let k=0;k<4;k++)disc(x,90-k*2,6.91,1.431,k%2?'#f2ebce':'#ded6c3')
      }
      shelf(400,57,85,4,21,'bar')
      fade(214,128,166,17,'#acaca2','#5f6060')
      for(let x of [227,263,304,342]){
        disc(x,126,14,5,'#554d42')
        rect(x-4,119,8,5,'#383633')
      }
      counter(19,146,452,64)
      for(const x of [49,107,307]){
        disc(x,144,10,2.429,'#252527')
        rect(x-1,131,2,13,'#33322e')
        rect(x-12,124,24,9.465,'#2e2924')
      }
    }else{
      rect(0,16,512,174,'#514336')
      for(let i=0;i<39;i++)rect(7+i*13,16,.993,129,'#231e183d')
      shelf(16,55,99,4,21,'bar')
      shelf(394,68,103,4,18,'bar')
      for(let i=0;i<3;i++)menu(125+i*86,33,81,51,'#f5c779')
      counter(91,147,335,62)
      espresso(193,142)
      for(let k=0;k<4;k++){
        const x=138+k*10.83
        for(let j=0;j<4+(k%2);j++){
          const y=135-j*3.127
          rect(x,y,7,6,'#ddccab')
          rect(x-1,y-.942,9,1.753,'#ece7d6')
        }
      }
      rect(324,138,60,4,'#493426')
      for(let i=0;i<3;i++)pastry(335+i*17,139,1)
      rect(324,122,60,16,'#d6e8e216')
      for(const x of [324,382])rect(x,122,1.42,16,'#b8af9d')
      rect(324,121,60,2,'#b8af9d')
      rect(273,128,24,15,'#888a82')
      rect(271,127,28,7,'#453e35')
    }
    fade(0,13,512,44,'#16130f8c','#18151400')
  }

  return {shelf,pendants,pastryCase,eatery}
}
