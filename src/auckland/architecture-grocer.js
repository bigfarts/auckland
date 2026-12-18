// Original artwork for the taped paper cards on Auckland's small superettes.
// Category lettering only. Prices, brands, hours, and dated offers vary by shop.
const cream='#fff1cf', ink='#152e47', red='#af211f', gold='#f6c949'
const reel=[
  ['#b11e22','#ef6650',cream,'ICE CREAM'],
  ['#1c5384','#6cbac7',cream,'MILK'],
  ['#f5da76','#eaa740','#4a2822','BREAD'],
  ['#19467a','#3397aa',cream,'COLD DRINKS'],
  ['#f4c84b','#ffe792','#183855','GROCERIES'],
  ['#e5c687','#f6e6bd','#773335','PIES'],
  ['#d1e2c6','#f6e4ac','#355436','FRUIT'],
  ['#382e25','#a7592b','#f8de94','SNACKS']
]

export function grocerArt(i,{oval,shape,box,type,wash}){
  const [base,face,label,caption]=reel[i]
  const font='900 29px Arial, sans-serif'
  box(0,0,128,192,base)
  box(4,4,120,184,wash(base,face,33,154))
  if(i===4){
    box(4,6,120,32,ink)
    type(64,31,caption,font,cream,113)
    const lines=['MILK','BREAD','SNACKS','ICE CREAM','COLD DRINKS']
    for(const [j,s] of lines.entries()){
      const y=66+27*j
      type(64,y,s,'900 26px Arial, sans-serif',j===3?ink:red,111)
      box(13,y+5,102,.873,'#87532d47')
    }
    return
  }
  const banner=i%3===1
  if(banner){
    shape(label,3,7,125,7,125,43,3,49)
    type(64,35,caption,font,base,110)
  }else type(64,36,caption,font,label,113)
  box(13,164,102,1,label)
  for(let j=0;j<3;j++)oval(53+j*11,174,2.3,2.3,label)
  oval(64,145,49,6,'#3a211b38')
  if(i===0){
    shape('#a55722',35,85,93,85,66,156,62,156)
    for(let j=0;j<5;j++){
      const x=38+j*5,y=99+11*j
      shape('#db9351',x,y,x+2,y+6,128-x-5,y+11,128-x-3,y+6)
      shape('#c17c39',128-x,y,128-x-2,y+6,x+5,y+11,x+3,y+6)
    }
    oval(64,86,32,9,'#692619')
    for(const [x,y,col] of [[51,81,'#e7ad7b'],[80,82,'#eb988c'],[65,61,cream]]){
      oval(x,y,22,21,col)
      oval(x-6,y-9,11,7,'#fff6ce51',-.44)
      for(let j=0;j<4;j++)oval(x+(j-1.5)*10,y+13,7,6,col)
    }
  }else if(i===1){
    for(const [x,y,lid] of [[30,61,'#418c56'],[56,54,'#1a5191']]){
      const colour=x===30?'#d6ded4':'#f9f4de'
      box(x+11,y+3,20,10,colour)
      shape(colour,x,y+25,x+11,y+9,x+30,y+9,x+43,y+25,x+43,145,x,145)
      box(x+9,y+1,24,8,lid)
      box(x+2,y+33,39,36,lid)
      type(x+21,y+57,'MILK','900 16px Arial',cream,35)
      box(x+32,y+21,8,121-y,'#19354d24')
      box(x+7,y+16,3,123-y,'#ffffff62')
    }
  }else if(i===2){
    oval(64,138,51,8,cream)
    for(let j=0;j<5;j++){
      const x=40+9*j,y=84+7*j,col=j===4?cream:'#bb702e'
      box(x-24,y-12,48,36,'#863814')
      oval(x,y-19,29,20,'#964218')
      box(x-22,y-12,44,34,col)
      oval(x,y-17,27,18,col)
      oval(x-6,y-23,17,7,'#fff3ad66',-.27)
    }
    for(let j=0;j<16;j++)oval(61+j*9%37,105+(j*7%27),1.8,1.3,'#c08a4c66')
  }else if(i===3){
    for(const [x,y,col] of [[12,87,red],[80,80,'#378a58'],[45,60,'#ea8832']]){
      oval(x+18,141,17,4,'#dedec3')
      box(x,y,36,142-y,col)
      oval(x+18,y,18,4,'#f6f5dc')
      oval(x+18,y,14,3,'#9c9d91')
      box(x+3,y+5,4,132-y,'#ffffff51')
      box(x+28,y+4,6,133-y,'#1a1c1847')
      oval(x+17,y+29,12,16,gold)
      oval(x+17,y+29,10,12,cream)
      for(let j=0;j<7;j++)oval(x+8+j*7%23,y+5+(j*17)%(130-y),1.28,1.7,'#ffffff97')
    }
  }else if(i===5){
    for(const [x,y] of [[51,88],[83,113]]){
      shape('#94501d',x-35,y,x+35,y,x+27,y+29,x-27,y+29)
      for(let j=-3;j<=3;j++)box(x+j*8,y+14,3,14,'#713918')
      oval(x,y,37,19,'#b96b20')
      oval(x,y-4,33,18,'#e9a33f')
      for(let j=-1;j<=1;j++)oval(x+12*j,y-4,6.2,2.7,'#893d18',-1.02)
      oval(x-13,y-14,11,3,'#ffe36b9c',-.24)
    }
  }else if(i===6){
    for(const [x,y,col] of [[49,85,'#f1a136'],[82,106,'#89a83d'],[45,116,'#ad2720']]){
      oval(x,y,25,24,col)
      oval(x-6,y-11,9,4,'#fff3bd68',-.69)
      oval(x+2,y-26,1.7,10,'#6b4021',.32)
      oval(x-5,y-30,10,5,'#578132',.56)
    }
  }else{
    for(const [x,y,col] of [[12,66,'#ae2b25'],[71,72,'#236842'],[43,81,'#194678']]){
      box(x,y,41,146-y,col)
      for(let j=0;j<7;j++)box(x+2+j*6,y,2,141-y,'#1c181334')
      box(x+1,y+8,39,3,'#381b1e47')
      oval(x+22,y+31,15,16,cream)
      oval(x+20,y+32,10,7,'#df792d',.62)
      oval(x+25,y+28,9,6,gold,-.37)
    }
  }
  // Faint edge curl and the print margin become apparent at the doorstep.
  box(3,2,122,2,'#fff7db64')
  box(3,186,122,3,'#2a1c1432')
}
