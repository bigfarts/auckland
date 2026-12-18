// Side-on interiors for the rear room projection. The counter faces
// and the windowside furniture are separate geometry. All dimensions in
// this file use the shared 512 × 256 canvas frame, with the floor at 203.
export function dining({c,rect,disc,fade,pick,random,plant}){
  const dark='#231f1b',steel='#8c8c85',pale='#eee9da',black='#15171a'
  const drinks=['#bc804b','#55432e','#aba17c','#31604a','#693528','#263636','#ae6245']
  const timber=['#72513a','#805538','#99704c','#a4734d','#785038']
  const tea=['#ac7860','#a36a40','#c2a182','#e4c997','#946369','#84967b','#bf9894']
  const bowls=['#d5c7af','#717977','#515454','#7f4231']
  const ceramic=['#8b7e6a','#796850','#656c74','#55544c','#52625c']

  function wash(x,y,r,col){
    const g=c.createRadialGradient(x,y,1,x,y,r)
    g.addColorStop(0,col)
    g.addColorStop(1,'#ffdfb000')
    rect(x-r,y-r,2*r,2*r,g)
  }
  function panelling(x,y,w,h,gap,ink){
    fade(x,y,w,h,ink?'#514237':'#a16b45',ink?'#382a22':'#704327')
    for(let a=x;a<x+w-4;a+=gap){
      rect(a,y,1.67,h,'#25130678')
      rect(a+2,y,1.154,h,'#f1bd8529')
      rect(a+2,y,gap-2,h,random()<.5?'#26181324':'#f0dbb015')
    }
  }
  function surface(x,y,w,h){
    const g=c.createLinearGradient(x,0,x+w,0)
    for(const [a,v] of [[0,'#5c5c58'],[.085,'#96948b'],[.124,'#bdbbb2'],
      [.462,'#838683'],[.71,'#a6a7a4'],[.87,'#727474'],[1,'#3c4144']])g.addColorStop(a,v)
    rect(x,y,w,h,g)
    rect(x,y,w,1.74,'#e3e0d7ae')
    rect(x,y+h-1.6,w,1.6,'#0b171dba')
  }
  function light(x,y,r,col){
    rect(x-.693,0,1.385,y,dark)
    rect(x-r*.21,y-r*.74,.42*r,.69*r,col)
    disc(x,y,r,r*.58,col)
    rect(x-r,y,r*2,r*.315,col)
    disc(x,y+r*.32,r,r*.164,'#ffeec7')
    disc(x,y+r*.29,r*.747,r*.116,'#fffde6')
    wash(x,y+r*.52,1.63*r,'#ffe3a239')
  }
  function tile(x,y,w,h,col){
    rect(x,y,w,h,col)
    for(let j=y;j<y+h;j+=9.637){
      rect(x,j,w,.826,'#201e1e5c')
      for(let i=x;i<x+w-12;i+=19.241){
        rect(i,j,.894,9.637,'#2825276a')
        rect(i+1,j+1,17.824,1.462,'#f7fffd32')
        if(random()<.28)rect(i+1,j+1,17.734,8.332,'#ffffdf10')
      }
    }
  }
  function board(x,y,w,h,col,contrast,art=false){
    rect(x-2,y-2,w+4,h+4,dark)
    rect(x,y,w,h,col)
    const step=(w-7)*.5
    if(art){
      const u=x+w*.71
      disc(u,y+h*.489,w*.237,h*.39,'#463123')
      disc(u,y+h*.494,w*.191,h*.314,'#d9823e')
      for(let i=0;i<12;i++){
        const a=6.2831*random(),r=random()
        disc(u+Math.cos(a)*r*w*.176,y+h*(.495+.294*Math.sin(a)*r),1.94,2.368,pick(['#854127','#c1491b','#e1bf6d']))
      }
    }
    for(let j=0;j<(art?1:2);j++){
      const u=x+3+j*step
      rect(u,y+4,step*.765,2.93,contrast)
      for(let k=y+9;k<y+h-3;k+=4.49){
        rect(u,k,step*(.37+.23*random()),1.166,contrast)
        rect(u+.669*step,k,step*.131,1.166,contrast)
      }
    }
  }
  function bottles(x,y,w,palette){
    for(let u=x+4;u<x+w-4;u+=6.93+1.328*random()){
      if(random()<.073)continue
      const h=11+8.54*random(),col=pick(palette)
      rect(u-2.64,y-.73*h,5.317,h*.73,col)
      disc(u,y-.729*h,2.647,2.492,col)
      rect(u-1.213,y-h,2.426,h*.371,col)
      rect(u-1.42,y-h-.643,2.84,2.27,random()<.5?dark:'#cab979')
      rect(u-2.32,y-.469*h,4.667,.301*h,random()<.328?dark:'#efe1c3')
      rect(u-1.92,y-.736*h,.813,h*.498,'#fff7dc78')
    }
  }
  function counter(x,w,y,style){
    rect(x+2,y,w-4,204-y,black)
    if(style===0||style===1)panelling(x,y,w,196-y,7.332,style===0)
    else if(style===2)tile(x,y,w,193-y,'#d4c7ae')
    else if(style===3)surface(x,y,w,194-y)
    else fade(x,y,w,196-y,'#7a6050','#4a3a32')
    rect(x-4,y-1,w+8,5.25,style===0?dark:'#ab9985')
    rect(x-4,y-2,w+8,1.741,'#d9cab3')
    fade(x,y+5,w,17,'#140b0794','#1a0e0600')
  }
  function stool(x,y,h,col){
    disc(x,y,10.255,2.013,'#09080575')
    rect(x-1.52,y-h,3.04,h,dark)
    rect(x-6.57,y-3,13.143,2.317,steel)
    disc(x,y-h,12.4,2.894,dark)
    rect(x-12.332,y-h-5,24.667,5.583,col)
    disc(x,y-h-5,12.316,2.634,col)
  }
  function register(x,y){
    rect(x-8,y-3,16,3,dark)
    rect(x-1.64,y-14,3.281,12,dark)
    rect(x-11,y-19,22,12.723,'#242c32')
    rect(x-8.6,y-17,18.47,9.612,'#485458')
    rect(x-6,y-14,13,1.45,'#846f5b')
  }

  // Timber bar with high stools, bottle shelves and hanging plants.
  function bar(){
    panelling(0,0,512,203,9.886,true)
    for(let j=0;j<4;j++){
      const x=17+124*j
      fade(x,21,107,112,'#221818','#89653d')
      for(let i=0;i<4;i++){
        const y=49+25*i
        bottles(x,y,106,drinks)
        rect(x-2,y,111,3.6,dark)
        rect(x,y+3.6,107,1.6,'#dbad79')
        fade(x,y+5,107,10,'#df9c422e','#eed76400')
      }
      if(j===1||j===2){
        const y=136
        rect(x+46,y-27,5,26,steel)
        rect(x+34,y-26,30,4,steel)
        for(let k=0;k<3;k++){
          rect(x+37+11*k,y-34,2.4,15,dark)
          disc(x+38+11*k,y-34,3.389,5.48,'#b88651')
        }
      }
      const px=x+24
      rect(px-.46,0,.92,30,dark)
      disc(px,31,13.723,13.158,'#364730')
      for(let t=0;t<22;t++)
        disc(px+(random()-.5)*26,31+(random()-.5)*22,1.484,2.297,pick(['#5b7046','#304532','#738242']))
    }
    counter(2,508,137,0)
    register(93,135)
    register(416,135)
    rect(5,177,498,2.713,'#ac8552')
    for(let i=0;i<9;i++)stool(29+56*i,204,42,pick(timber))
    for(let i=0;i<3;i++)light(116+i*128,48+5*(i%2),12,'#3a2d25')
  }

  function bowlStack(x,y,n,col){
    for(let i=0;i<n;i++){
      const v=y-i*3.69
      disc(x,v-4.698,9.354,5.426,col)
      rect(x-9.736,v-7.529,19.423,2.112,'#e8d6b9')
      rect(x-8.472,v-4.846,16.994,1.621,'#211a1337')
    }
  }

  // Open kitchen and a pass under copper-coloured shades.
  function family(){
    tile(0,0,512,167,'#938367')
    for(const x of [0,388]){
      panelling(x,0,124,201,10,true)
      for(let k=0;k<2;k++){
        const u=x+13+k*52
        rect(u-3,19,48,84,'#331c18')
        fade(u,22,42,78,'#a7462c','#642922')
        for(let j=0;j<7;j++){
          rect(u+2.332+5.5*j,22,1.191,78,'#3d211a6d')
          rect(u+3.582+5.5*j,22,.889,78,'#f1ba8032')
        }
        wash(u+22,50,29.88,'#f7a14f49')
      }
    }
    surface(131,5,250,62)
    rect(128,63,256,6,black)
    rect(141,68,231,3,'#ffe5b7')
    fade(137,71,235,48,'#ffc68e59','#e7763900')
    rect(145,94,222,4,dark)
    for(let i=0;i<6;i++)bowlStack(158+i*35,93,3,pick(bowls))
    surface(139,124,232,27)
    for(let i=0;i<4;i++){
      const x=169+53*i
      disc(x,124,20,3.757,dark)
      surface(x-17,106+3*(i%3),34,18-3*(i%3))
      rect(x-7,103+3*(i%3),14,3,dark)
    }
    counter(53,406,148,4)
    for(let j=0;j<15;j++){
      const x=62+26*j
      rect(x,157,18.7,34.2,'#45342a')
      rect(x+1.5,159,16.3,30.1,'#806346')
    }
    register(112,146)
    for(let i=0;i<6;i++)bowlStack(218+i*24,146,1+i%4,pick(bowls))
    plant(32,202)
    plant(483,201)
    for(let i=0;i<3;i++)light(66+188*i,i===1?38:58,15.171,'#703623')
  }

  // A low timber header, divided cloth valance and a cold food case.
  function noodleBar(){
    panelling(0,0,512,204,9.374,false)
    tile(104,40,304,117,'#beb19a')
    rect(123,95,267,4.7,dark)
    for(let i=0;i<10;i++)bowlStack(137+i*26,95,2+i%3,pick(ceramic))
    surface(114,113,283,23)
    for(const x of [8,417]){
      rect(x,31,87,106,'#3d3429')
      for(let j=0;j<4;j++){
        bottles(x+1,56+j*25,82,drinks)
        rect(x-2,56+j*25,90,3.1,'#b3814d')
      }
    }
    rect(0,18,512,11,'#5d3c26')
    for(let j=0;j<7;j++){
      const x=100+j*44,h=38+2.139*Math.sin(j)
      fade(x,29,42.7,h,'#182326','#34434a')
      rect(x+6,31,3,h-2,'#4c626626')
      rect(x+12,31,2.6,h-2,'#10232c33')
      if(j%2){
        disc(x+21,50,8.164,8.164,'#c5b899')
        disc(x+21,48,6.286,4.373,'#384445')
        rect(x+19.678,52,2.837,5.783,'#384445')
      }
    }
    counter(0,512,139,1)
    surface(116,112,175,24)
    fade(118,112,171,24,'#513527','#3a2317')
    for(let j=0;j<14;j++){
      const x=121+j*11.683
      rect(x,127,10,4.22,pale)
      disc(x+4.8,126.532,5.58,2.72,pick(['#da7139','#ab4731','#ddaf68','#90a267']))
    }
    rect(118,113,171,2.653,'#ffedcc')
    rect(128,114,27,20,'#d8e9f321')
    rect(271,114,7,20,'#d8e9f333')
    register(417,137)
    for(let i=0;i<4;i++)bowlStack(311+i*22,137,3,pick(bowls))
    for(let i=0;i<8;i++)stool(27+63*i,204,43,'#382829')
    for(const x of [62,450]){
      rect(x-.759,0,1.53,39,dark)
      disc(x,49,13.214,19.332,'#a33120')
      rect(x-6,29,12,4,dark)
      rect(x-6,65,12,4,dark)
      for(let i=0;i<7;i++)rect(x-11,37+i*3.76,22,.792,'#f674484b')
      wash(x,48,32,'#ffa86962')
    }
  }

  function teaBar(){
    tile(0,0,512,154,'#b4bdb3')
    for(let j=0;j<5;j++){
      const u=56+j*81
      board(u,21,76,42,pale,'#776a5c')
      const tone=pick(tea)
      rect(u+27,67,22,21,tone)
      rect(u+25,65,26,5,steel)
      rect(u+36,59,5,9,'#47443e')
    }
    for(const x of [10,324]){
      const span=178
      rect(x,107,span,4.613,dark)
      rect(x,108,span,1.6,'#efd5af')
      for(let i=0;i<9;i++){
        const h=15.528+3.4*random()
        const u=x+6+i*18.836
        const tone=pick(tea)
        rect(u,107-h,14.314,h,tone)
        rect(u-1,103.728-h,16.62,4.238,'#886b4c')
        rect(u+4,95,6.212,8.62,'#e8d3b0')
      }
    }
    surface(194,80,124,63)
    for(let j=0;j<3;j++){
      const x=198+j*41
      rect(x,92,34,33,black)
      rect(x+12,98,9,14,steel)
      rect(x+8,113,18,9,'#c09677')
      disc(x+17,112.732,8.437,2.37,'#e2d4bd')
    }
    counter(14,484,139,2)
    rect(13,146,488,2.143,'#ffe8c3')
    for(const u of [55,339])for(let j=0;j<5;j++){
      const x=u+14*j,count=8+j%3
      for(let k=0;k<count;k++){
        rect(x,135-k*2.968,10.312,3.435,'#d1d3c2')
        rect(x-1,134-k*2.968,12.313,.954,'#f5ecde')
      }
    }
    register(451,137)
    register(147,137)
    for(const x of [39,473])light(x,59,12,'#d5c198')
  }

  function takeaway(){
    rect(0,0,512,203,'#534134')
    tile(6,57,500,90,'#999893')
    for(let i=0;i<5;i++)board(9+i*99,17,93,45,i%3?'#ece3c8':'#a23527',i%3?'#4d3024':'#f9ddb1',true)
    surface(118,67,274,26)
    rect(116,91,278,4.319,dark)
    rect(124,94,261,2.6,'#ffeda4')
    fade(117,96,277,41,'#ffe1ac53','#d0923d00')
    for(let i=0;i<5;i++){
      const x=133+i*53
      surface(x,115,43,18)
      rect(x+4,118,36,11,dark)
      rect(x+5,120,34,2.5,'#a67749')
    }
    for(const x of [16,394]){
      rect(x,70,99,65,black)
      for(let i=0;i<3;i++){
        const y=90+i*21
        bottles(x+1,y,97,drinks)
        rect(x+1,y,97,2.36,steel)
      }
    }
    counter(3,506,138,3)
    rect(6,149,501,33.482,'#902e1e')
    for(let i=1;i<9;i++)rect(i*56,148,1.076,45,dark)
    register(88,136)
    register(189,136)
    for(let j=0;j<3;j++){
      const x=297+j*47
      for(let k=0;k<5+j;k++){
        const y=132-k*4.236
        rect(x,y,42,4.13,k%2?'#c89969':'#b1825a')
        rect(x+1,y+2.188,38,1.291,'#883d2a')
      }
    }
  }
  const menus=[bar,family,noodleBar,teaBar,takeaway]
  return index=>{
    fade(0,0,512,256,'#806347','#29231d')
    menus[index]()
    fade(0,0,512,47,'#0e0e11c9','#0d0e1300')
    fade(0,167,512,54,'#120b0900','#160f0ccd')
    rect(0,206,512,50,'#251e1c')
  }
}
