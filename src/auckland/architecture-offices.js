// Raster artwork in the same 512 by 256 room frame as the other shops.
// The rear reception counter and foreground chairs occupy separate depths.
export function offices({rect,disc,fade,pick,random,plant,counter}){
  const dark='#272724',wood='#84644d',oak='#ba916b',paper='#dfded2'
  const files=['#915043','#ded7c9','#b29b75','#63757b','#354955','#466469']
  function seat(x,y,w,c){
    disc(x+w/2,y+2,w*.707,5,'#211e1e4e')
    for(const edge of [x+3,x+w-6]){
      rect(edge,y-39,3,39,'#272a2a')
      rect(edge+.3,y-18,1,18,'#aea59c')
    }
    rect(x-1,y-32,w+2,6,c)
    fade(x,y-52,w,24,c,'#302d2b')
    rect(x+1,y-31,w-2,2,'#c1b9a6a1')
    rect(x+2,y-30,w-4,6,c)
  }
  function picture(x,y,w,h){
    rect(x+2,y+3,w,h,'#241d1858')
    rect(x,y,w,h,dark)
    rect(x+2,y+2,w-4,h-4,paper)
    const t=y+h*.55
    fade(x+5,y+5,w-10,h-10,'#496f82','#e1e8d9')
    rect(x+5,t,w-10,h*.45-5,'#779ca0')
    for(let k=0;k<28;k++){
      const z=k*(w-10)/28
      const d=2.4+5*random()+Math.sin(k*.418)*2.7
      const tone=k<12?'#4a5949':'#637366'
      rect(x+5+z,t-d,(w-10)/28+.3,d,tone)
      rect(x+5+z,t+random()*6,(w-10)/28,.7,'#e8f2d1b0')
    }
    rect(x+6,t+4,w*.245,h*.247,'#8d7255')
    disc(x+10,t+4,w*.077,h*.233,'#263b30')
  }
  function doors(x,y,w,h,light){
    rect(x-3,y-3,w+7,h+4,dark)
    fade(x,y,w,h,'#342f2b',light?'#87a9ae':'#997056')
    const header=h*.263
    rect(x,y+header-2,w,2,light?'#cad7d4':'#eddbab')
    for(let j=0;j<9;j++){
      const k=x+(w/9)*j,v=y+header+random()*15
      rect(k,v,w/9+.3,h*.443,light?pick(['#6e7776','#607172','#747b74']):'#584e42')
      rect(k+.6,v+1,w/18,29,'#121c1c4f')
    }
    rect(x,y+h*.733,w,h*.27,'#2c2e2d')
    for(let k=x;k<x+w-1;k+=w/3){
      rect(k,y,2.29,h,dark)
      rect(k+1,y,.8,h,'#cac3b2')
      rect(k+5,y,4,h,'#f0f2ed12')
    }
    rect(x,y+h*.508,w,1.4,'#f5f0d2d1')
    if(light)for(let k=y+4;k<y+h*.36;k+=2.83)rect(x,k,w,1.7,'#cdc8b5a2')
  }
  function reception(health){
    const tone=health?'#cbc7b8':'#927158'
    fade(0,19,512,189,health?'#888985':'#695243',tone)
    rect(0,198,512,7,'#473c34')
    doors(health?323:67,43,114,154,health)
    const frame=health?188:232
    rect(frame-23,20,161,178,health?'#92aaa8':'#835b43')
    if(!health)for(let x=frame-23;x<frame+134;x+=4.6)rect(x,21,1.4,174,'#48312c')
    else for(let k=0;k<3;k++)rect(frame-21+k*57,21,.8,174,'#536964')
    picture(frame-5,53,health?78:92,59)
    const left=health?49:382
    // Two small framed prints above a filing cabinet, with a scanner
    // on top. Leave the waiting room free of merchandise.
    for(let i=0;i<2;i++){
      const a=left-3+i*41
      rect(a+1,60,35,49,'#251e1954')
      rect(a,58,35,49,dark)
      rect(a+2,60,31,45,paper)
      rect(a+5,63,25,35,i?'#cebb96':'#88a5ab')
      disc(a+15+i*6,74,7,7,i?'#934f35':'#efdcaf')
      rect(a+5,89-i*5,25,9+i*5,i?'#796456':'#425e5c')
    }
    rect(left-5,132,81,65,dark)
    rect(left-6,130,83,5,oak)
    rect(left+13,117,37,13,'#999b94')
    rect(left+16,122,31,6,dark)
    rect(left+20,126,23,4,paper)
    rect(left+12,115,39,4,'#343433')
    rect(left+17,112,26,3,paper)
    for(let j=0;j<3;j++){
      rect(left-3,137+j*20,77,18,health?'#9caba9':wood)
      rect(left+24,140+j*20,20,2,'#424640')
    }
    const u=health?123:184
    counter(u,145,189,62)
    rect(u+2,148,185,2,'#2e2823')
    rect(u+9,152,169,43,health?'#78918f':'#6e5340')
    if(!health)for(let k=u+10;k<u+172;k+=6.12)rect(k,152,3.2,43,oak)
    else rect(u+9,156,169,7,'#d7ded2')
    rect(u-5,145,198,2,paper)
    rect(u+44,143,27,2,dark)
    rect(u+55,135,5,9,'#454942')
    rect(u+34,112,47,26,'#222623')
    fade(u+36,113,43,22,'#444745','#2a2d2b')
    rect(u+37,114,41,1,'#90928d')
    for(let j=0;j<6;j++)rect(u+40+j*2,128,1,5,dark)
    rect(u+147,133,21,7,dark)
    rect(u+148,127,19,6,paper)
    for(let j=0;j<4;j++){
      const x=u+12+j*53
      fade(x,27,42,96,'#ffda9352','#ffdc9200')
      rect(x+11,25,19,1.5,'#ffefc9')
    }
    disc(u+161,72,13,13,dark)
    disc(u+161,72,11,11,paper)
    rect(u+160,66,1.5,6,dark)
    rect(u+161,71,7,1.5,dark)
  }
  function lounge(health){
    plant(53,246)
    if(health){
      for(let j=0;j<3;j++)seat(328+j*46,247,43,'#566d73')
      seat(86,246,42,'#465e5b')
      rect(139,217,54,4,wood)
      for(let x of [143,184])rect(x,220,3,28,dark)
      for(let j=0;j<3;j++)rect(149+j*4,215-j*2,25,2,pick(files))
      return
    }
    seat(343,246,52,'#48413b')
    rect(304,186,126,9,oak)
    for(let x of [312,418])rect(x,194,4,54,'#3e3934')
    rect(348,159,38,21,'#232422')
    rect(366,177,4,9,'#363734')
    rect(395,179,15,7,'#beb7a8')
    for(let i=0;i<7;i++)rect(315+i*2,178+random()*4,9,1.4,pick(files))
    plant(451,245)
    seat(97,248,47,'#654f46')
  }
  return (health,front)=>front?lounge(health):reception(health)
}
