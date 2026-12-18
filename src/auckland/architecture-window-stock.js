// Extra themes for the actual commercial mix of a street. Drawings
// use the same 512 x 256 reference frame as the small shop fixtures.
// The rear wall, suspended lights and the near display remain separate
// so camera travel reveals aisle space and independent silhouettes.
export function roomDisplays({c,rect,disc,fade,pick,random,goods,plant}){
  const ink='#2d3031',grey='#777f7e',ivory='#ebe9de',bronze='#af8252'
  const upholstery=['#5a6862','#554c41','#b29368','#344247','#a17c56']
  const cloth=['#735848','#ceb593','#946041','#a3a49b','#445453','#627983','#7f8d8f','#385061','#c8bbb1']
  const square=(x,y,w,h,r,colour)=>{
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fillStyle=colour
    c.fill()
  }
  const light=(x,y,l)=>{
    rect(x,y,l,3,'#f6efc5')
    rect(x-1,y+3,l+2,2,'#efe7ca3c')
    fade(x-6,y+4,l+12,28,'#f2e6ac1e','#f2e6ac00')
  }
  function room(base,top,dark){
    fade(0,0,512,206,top,base)
    rect(0,200,512,56,dark)
    rect(0,198,512,4,ink)
    for(let i=0;i<4;i++)light(17+i*131,13,56)
  }
  function leaves(x,y,w,h){
    const frame='#5e605b'
    rect(x-3,y-2,w+6,h+2,frame)
    fade(x,y,w,h,'#6f7677','#b4b4ad')
    for(let j=0;j<w;j+=4){
      rect(x+j,y+j*.02,3.2,h,'#e0dbd884')
      rect(x+j,y,1.187,h,'#45413e34')
    }
    rect(x+w*.5,y,2,h,ink)
    for(let k=0;k<2;k++)rect(x+w*.5+(k?-6:7),y+h*.467,1.4,h*.186,ink)
  }
  function desktop(x,y,w){
    rect(x-6,y-3,12,3,ink)
    rect(x-1,y-12,2,9,ink)
    square(x-w*.5,y-w*.59-9,w,w*.59,1.8,'#262a2b')
    rect(x-w*.157,y-w*.434,w*.314,w*.219,'#343739')
    rect(x-w*.064,y-w*.31,w*.128,1.458,grey)
  }
  function laptop(x,y,w){
    rect(x-1,y-3,w+2,3,ink)
    rect(x,y-w*.581-3,w,w*.581,ink)
    fade(x+2,y-w*.581,w-4,w*.5,'#57788b','#bcab91')
    for(let k=0;k<9;k++){
      const h=3+random()*w*.209
      rect(x+2+k*(w-4)/9,y-h-4,(w-4)/9,h,'#465454')
    }
    rect(x+6,y-w*.479,w*.38,2,ivory)
  }
  function stand(x,y,w,h,col=bronze){
    rect(x+5,y-8,w-10,8,ink)
    fade(x,y-h,w,h-7,col,'#554333')
    rect(x-3,y-h-4,w+6,5,ivory)
    rect(x,y-h+1,w,2,'#261e1e')
    rect(x+3,y-h+4,w-6,3,'#bdad8d53')
    rect(x+4,y-h+12,w-8,2,'#30292055')
  }
  function artwork(x,y,w,h,i){
    rect(x+4,y+3,w,h,'#271e1366')
    rect(x,y,w,h,ink)
    rect(x+2,y+2,w-4,h-4,ivory)
    rect(x+5,y+5,w-10,h-10,pick(cloth))
    disc(x+w*.319,y+h*.413,h*.186,h*.186,i%2?'#eddaca':'#c29874')
    rect(x+w*.505,y+h*.291,w*.317,h*.524,pick(cloth))
    rect(x+w*.191,y+h*.617,w*.46,h*.057,ink)
  }
  function office(front){
    if(front){
      stand(14,249,126,58,'#888d8e')
      desktop(78,186,44)
      plant(457,247)
      return
    }
    room('#c1b8a6','#78756d','#403a34')
    for(let k=0;k<4;k++)leaves(15+118*k,46,111,141)
    for(let j=0;j<2;j++){
      const x=53+264*j
      stand(x,201,116,46,'#737874')
      desktop(x+42,151,39)
      desktop(x+84,151,38)
    }
    rect(249,27,13,173,ink)
    plant(226,197)
  }
  function lobby(front){
    if(front){
      plant(45,252)
      rect(369,205,119,9,'#5b4633')
      for(const x of [374,478])rect(x,214,5,36,ink)
      for(let k=0;k<4;k++)rect(368+30*k,201,28,6,'#cad0c2')
      return
    }
    room('#afa69a','#8d8270','#453d34')
    for(let k=0;k<5;k++)rect(24+111*k,22,1,177,'#645b528f')
    const panel=138
    rect(24,54,panel,146,'#454746')
    for(let j=0;j<2;j++){
      const x=28+66*j
      fade(x,58,62,141,'#7e8079','#b7ac96')
      rect(x+31,58,1,141,'#383735')
      rect(x+24,62,14,4,'#262927')
      rect(x+31,64,2,1,'#fca24c')
    }
    rect(298,43,197,134,'#544633')
    for(let i=0;i<7;i++)for(let j=0;j<9;j++){
      const x=301+27.4*i,y=47+j*14
      rect(x,y,26,13,pick(['#bba688','#cec2ad','#aa8c66']))
      rect(x+3,y+2,20,1.8,ink)
      rect(x+3,y+7,7,2,ivory)
    }
    artwork(194,64,81,74,2)
    plant(189,206)
  }
  function bed(x,y,w,col,i){
    const h=w*.371
    rect(x+4,y-3,w-8,2,'#191712')
    square(x,y-h-33,w,37,4,col)
    for(let j=0;j<7;j++)rect(x+(j+.516)*w/7,y-h-31,1,29,'#513d3873')
    rect(x+4,y-h+5,w-8,h-8,col)
    square(x+1,y-h,w-2,h*.54,4,ivory)
    fade(x+3,y-h+4,w-6,h*.452,'#ebede4','#aca997')
    for(const side of [-1,1])square(x+w*(side<0?.087:.53),y-h-14,w*.38,17,5,'#e2ddd3')
    const throwTone=cloth[(i+4)%cloth.length]
    square(x-1,y-h+2,w+2,h*.312,2,throwTone)
    rect(x+w*.791,y-h+7,w*.116,7,'#ecebe6')
  }
  function bedding(front){
    if(front){
      bed(8,249,151,'#584941',3)
      bed(351,249,158,'#97754d',2)
      return
    }
    room('#e7e1d6','#b2aea5','#5b5956')
    for(let j=0;j<3;j++){
      const x=16+165*j
      if(j===1)artwork(x+23,41,86,49,3)
      else{
        rect(x+14,65,103,3,'#997651')
        rect(x+17,62,26,2,grey)
      }
      bed(x,201,121,pick(upholstery),j)
      if(j===2)plant(x+139,195)
      else stand(x+124,201,31,32)
    }
  }
  function sofa(x,y,w,col,i){
    for(const v of [x+6,x+w-9])rect(v,y-14,3,14,ink)
    square(x,y-57,w,41,6,col)
    rect(x+3,y-29,w-6,18,col)
    rect(x+3,y-18,w-6,5,'#28181730')
    for(let j=0;j<3;j++){
      const u=x+10+j*(w-20)/3
      square(u,y-55,(w-20)/3-1,26,6,'#ebe4cd36')
      square(u,y-27,(w-20)/3-2,8,2,'#e0ccbb6c')
      rect(u,y-21,(w-20)/3-1,1.5,'#422f2a71')
    }
    for(const u of [x-3,x+w-7])square(u,y-38,11,26,3,col)
    square(x+14,y-45,18,19,4,cloth[i])
  }
  function floorLamp(x,y){
    rect(x-7,y-2,14,2,ink)
    rect(x-1,y-85,2,84,bronze)
    square(x-14,y-106,28,28,3,'#efdaa4')
    light(x-11,y-83,22)
  }
  function furniture(front){
    if(front){
      sofa(17,248,157,pick(upholstery),2)
      floorLamp(419,253)
      stand(378,249,67,24)
      return
    }
    room('#ded6c7','#978f7e','#584937')
    artwork(51,43,112,61,2)
    sofa(17,204,152,pick(upholstery),7)
    floorLamp(199,203)
    stand(237,204,134,48)
    artwork(282,46,69,87,1)
    sofa(384,204,112,pick(upholstery),5)
    plant(462,134)
  }
  function electrical(front){
    if(front){
      for(const x of [17,349]){
        stand(x,249,147,64,grey)
        for(let j=0;j<3;j++)laptop(x+3+j*48,181,38)
      }
      return
    }
    room('#93908c','#585962','#393737')
    for(let i=0;i<6;i++){
      const x=6+84*i
      const h=i%2?68:72
      laptop(x,h+23,79)
      laptop(x,145,78)
      rect(x,149,81,4,ink)
      for(let j=0;j<5;j++){
        const y=154+j%3
        rect(x+j*16,y,15,198-y,pick(cloth))
        rect(x+j*16+2,y+3,9,14,ivory)
      }
    }
  }
  function pendant(x,h,w,col){
    rect(x-.6,0,1.2,h,ink)
    disc(x,h+w*.27,w*.488,w*.103,'#ffe6b2')
    disc(x,h,w*.5,w*.302,col)
    rect(x-w*.492,h,w*.986,w*.187,col)
    light(x-w*.322,h+w*.197,w*.644)
  }
  function lighting(front){
    if(front){
      for(let i=0;i<4;i++)pendant(31+i*145,63+random()*45,33+random()*23,pick(cloth))
      floorLamp(98,249)
      floorLamp(447,252)
      return
    }
    room('#b19d89','#594a3a','#382f28')
    for(let i=0;i<13;i++)pendant(19+i*39,41+random()*58,26,pick(upholstery))
    for(let i=0;i<7;i++)floorLamp(16+i*75,196)
    stand(128,201,192,32)
  }
  function shoes(front){
    const cols=front?5:13,n=front?3:6
    if(!front)room('#7a7978','#2d3131','#343333')
    for(let k=0;k<(front?2:1);k++){
      const x=k?349:5,width=front?158:501,h=front?243:196
      rect(x,h-n*23,width,n*23,ink)
      for(let i=0;i<n;i++){
        const y=h-i*23
        rect(x,y-3,width,3,'#bdada0')
        for(let j=0;j<cols;j++){
          const u=x+(j+.5)*width/cols
          const col=pick(cloth)
          square(u-11,y-10,22,5,2,col)
          square(u+2,y-14,9,8,3,col)
          rect(u-11,y-6,23,2.5,ivory)
          rect(u+1,y-9,6,1,'#e1bf84')
        }
      }
    }
  }
  function fabric(front){
    if(!front)room('#8b8279','#6c6a64','#3b312e')
    for(const x of front?[9,349]:[12,181,351]){
      const h=front?243:202
      const tall=front?76:139
      for(let k=0;k<10;k++){
        const u=x+k*15
        const col=cloth[(k+Math.floor(x/18))%cloth.length]
        rect(u,h-tall,14,tall,col)
        rect(u,h-tall,4,tall,'#00000026')
        rect(u+8,h-tall,3,tall,'#ffffff34')
        disc(u+7,h-tall,7,2,'#ecdfd3')
        disc(u+7,h-tall,3,1.5,ink)
        rect(u,h-24,13,9,ivory)
      }
      rect(x-1,h-9,152,9,'#805335')
    }
  }
  function packs(front){
    if(!front)room('#766c61','#3b4041','#323230')
    for(const x of front?[13,359]:[1,128,255,382]){
      const w=front?137:126,y=front?245:202
      const n=front?3:5
      for(let j=0;j<n;j++){
        const v=y-j*29
        const cols=4+Math.floor(random()*3)
        const col=pick(goods),stripe=pick(cloth)
        for(let k=0;k<cols;k++){
          const a=x+k*w/cols,b=w/cols-1
          rect(a,v-27,b,25,col)
          rect(a,v-24,b,6,ivory)
          rect(a+2,v-22,b*.41,2,ink)
          rect(a+2,v-16,b*.69,7,stripe)
          rect(a,v-10,b,3,'#00000027')
        }
        rect(x,v-2,w,2,grey)
        rect(x+w*.241,v-4,13,5,'#eee6c9')
      }
    }
  }
  const scenes=[office,lobby,bedding,furniture,electrical,lighting,shoes,fabric,packs]
  return (kind,front)=>{
    scenes[kind](front)
    if(!front){
      fade(0,0,512,56,'#0e10133e','#0e101300')
      fade(0,183,512,73,'#12131700','#1213178d')
    }
  }
}
