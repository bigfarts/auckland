import {sash,dentils,parapet,roundArch,timberDoor,returned,white} from './university-classical.js'
import {body,hip,chimney,elevation,hood,bowWindow,curvedLace,cream,pine,putty,red,iron,slate} from './university-princes-timber.js'

function post(f,x,y,t,d,colour,ink=pine){
  f.box(x,y,d,.127,t-y,.153,colour)
  if(f.far)return
  f.box(x,y,d,.183,.813,.188,colour)
  f.box(x,t-.354,d,.193,.323,.209,colour)
  if(!f.coarse)for(let h of [y+.128,y+.72,y+.821,t-.322,t-.189,t-.092])f.box(x,h,d,.228,.055,.247,ink)
}
function leanTo(f,l,r,back,front,top,y,colour,fascia=cream){
  f.face(colour,[l,y,front],[r,y,front],[r,top,back],[l,top,back],27)
  f.face(putty,[l,top-.108,back],[r,top-.108,back],[r,y-.108,front],[l,y-.108,front])
  f.string(l,r,y-.151,y+.022,front+.071,fascia,front-.143,true)
  if(!f.coarse){
    f.string(l,r,y-.037,y+.045,front+.147,colour,front-.061)
    for(const x of [l,r])f.line([x,y-.055,front],[x,top-.055,back],.146,fascia,.153)
    if(f.detail){
      const n=Math.round((r-l)/.68)
      for(let j=1;j<n;j++){
        const x=l+j*(r-l)/n
        f.line([x,y-.126,front-.049],[x,top-.126,back+.01],.056,fascia,.108)
      }
    }
  }
}
function trim(f,l,r,top,d,ink,body){
  f.string(l-.084,r+.076,top-.188,top-.093,d+.197,ink,d-.033,true)
  if(f.coarse)return
  f.string(l,r,top-.462,top-.323,d+.104,body,d-.021)
  f.string(l,r,top-.426,top-.376,d+.133,ink,d+.087)
  dentils(f,l+.103,r-.119,top-.304,d+.167,.284)
}
export function sonoma(f,s){
  const burgundy=0x793a34,y=s.floor,t=53.251,z=-2.134
  const bounds=[-6.687,-16.762,6.659,z]
  const walls=body(f,bounds,y,t,pine,true,4.191)
  hip(f,bounds,t+.031,55.834,red,3.787,.374)
  const rear=[-4.098,-25.687,1.208,-16.731]
  const a=body(f,rear,44.993,48.199,cream)
  hip(f,rear,48.292,49.786,red,0,.138)
  const l=body(f,[6.606,-17.072,8.543,-4.992],45.216,48.704,pine)
  leanTo(f,6.658,8.721,-17.091,-4.934,49.187,48.822,red)
  elevation(walls[3],y,t,3.71,burgundy,2.799,1.103)
  elevation(walls[2],44.877,52.976,4.168,burgundy,3.186,1.02)
  elevation(walls[1],y,t,3.627,burgundy,3.226,1.018)
  if(!f.far){
    elevation(a[2],45.022,null,3.177,burgundy,2.554,.979)
    elevation(l[1],45.232,null,3.296,burgundy)
  }
  // Six sashes above the bullnose awning. The lower pairs come out to
  // meet the edge of the porch and join the narrower side lights.
  for(let i=0;i<6;i++)sash(f,(i-2.5)*2.092,1.011,50.018,52.418,z+.031,{colour:burgundy,hood:false})
  timberDoor(f,0,1.42,y,2.875,z+.043,burgundy)
  trim(f,-6.658,6.648,t,z,pine,cream)
  for(const side of [-1,1]){
    const centre=side*3.673
    const [g,w]=returned(f,centre-1.846,z+.733,centre+1.846,z+.733)
    g.box(0,y-.382,-.382,w*2,3.623,.764,cream)
    for(let i=-1;i<=1;i++)sash(g,i*1.056,.883,y+.722,48.527,.031,{colour:burgundy,hood:false})
    for(const edge of [-1,1])g.post(edge*(w-.101),y,48.991,.174,.087,white)
    if(!f.coarse){
      g.string(-w,w,46.341,46.469,.151,burgundy)
      g.string(-w,w,48.588,48.665,.117,burgundy)
    }
    for(const x of [1.32,3.487,5.467,6.502])post(f,side*x,y,49.049,-.071,pine)
  }
  leanTo(f,-6.807,6.83,z-.041,-.469,49.692,49.343,red)
  leanTo(f,-6.804,6.828,-.479,.189,49.349,49.109,red,pine)
  if(!f.coarse)for(let x of [-6.502,-5.467,-3.487,-1.32,1.32,3.487,5.467,6.502]){
    for(let j of [-1,1]){
      if(x*j>6)continue
      f.rod([[x,48.375],[x+j*.242,48.779],[x+j*.561,48.933]],.05,.046,pine)
      if(f.detail)f.rod([[x,48.691],[x+j*.169,48.624],[x+j*.239,48.858],[x+j*.192,48.937]],.033,.078,pine)
    }
  }
}
export function ellesmere(f,s){
  const y=s.floor,z=-2.033,t=54.399,reed=0x705949,light=0xd9ccb3
  const primary=[-6.102,-16.347,5.855,z]
  const wall=body(f,primary,y,t,pine,true,4.061)
  hip(f,primary,t+.018,56.684,slate,1.21,.332)
  const rear=[-6.136,-26.782,7.204,-15.221]
  const wr=body(f,rear,46.026,52.618,cream)
  hip(f,rear,52.623,56.498,slate,0,.297)
  const addition=[5.677,-16.246,8.201,-3.21]
  const side=body(f,addition,46.771,53.882,cream)
  leanTo(f,5.718,8.412,-16.413,-3.126,54.008,53.954,slate)
  const bay=body(f,[-7.769,-14.317,-5.968,-8.666],46.875,53.981,pine)
  leanTo(f,-7.887,-5.963,-14.312,-8.485,54.189,54.065,slate)
  elevation(wall[3],y,t,3.654,reed)
  elevation(wr[1],46.039,52.633,3.248,reed)
  elevation(wr[2],46.188,52.632,3.217,reed)
  elevation(wr[3],46.113,52.629,3.276,reed)
  elevation(side[0],46.773,53.876,3.49,reed,2.358,1.344)
  elevation(side[1],46.773,53.876,3.49,reed)
  elevation(bay[3],46.877,53.963,3.561,reed,2.644)
  chimney(f,6.239,-15.414,53.034,57.154,.961,0x84715f)
  const centre=-1.506
  body(f,[-1.617,-2.15,1.617,centre],y,54.681,pine)
  for(let i=-1;i<=1;i++){
    const x=i*3.976,d=i===0?centre:z
    for(const side of [-1,1]){
      bowWindow(f,x+side*.401,.651,51.131,53.125,d+.033,reed,true)
      if(i!==0)sash(f,x+side*.68,1.169,y+.712,49.859,d+.045,{colour:reed,hood:false,split:.663})
    }
    if(i!==0)hood(f,x,2.627,49.932,d+.061,reed)
    roundArch(f,x,52.527,1.941,.858,d+.199,.133,.144,reed)
    f.string(x-1.128,x+1.128,50.979,51.137,d+.239,reed,d,true)
    for(let side of [-1,1])f.post(x+side*.907,51.113,52.564,.137,d+.199,reed,d-.035)
  }
  trim(f,-6.291,6.06,t,z,reed,light)
  trim(f,-1.708,1.708,54.543,centre,reed,light)
  f.stone(cream,[[-2.024,t-.136],[2.024,t-.136],[0,56.052]],centre+.038)
  const roof=[[-2.351,t-.118],[0,56.071],[2.351,t-.118]]
  f.rod(roof,.18,centre+.251,reed)
  f.rod(roof.map(([x,h])=>[x*.914,h-.043]),.077,centre+.347,light)
  if(!f.far){
    f.rod(roof.map(([x,h])=>[x*.707,h-.309]),.061,centre+.138,reed)
    f.line([0,56.01,centre+.104],[0,56.901,centre+.104],.072,reed)
    f.face(slate,[-2.287,t-.018,centre+.141],[0,56.021,centre+.141],[0,56.228,-5.689],[-2.287,55.563,-5.689],27)
    f.face(slate,[0,56.021,centre+.141],[2.287,t-.018,centre+.141],[2.287,55.563,-5.689],[0,56.228,-5.689],27)
  }
  timberDoor(f,0,1.081,y,2.902,centre+.077,0x6a3025,false)
  if(f.far)return
  roundArch(f,0,49.543,1.41,.56,centre+.161,.143,.155,reed)
  for(let side of [-1,1]){
    const x=side*1.093
    post(f,x,y,50.243,-.043,reed,light)
    f.box(x,y-.076,-.61,.373,.739,1.563,cream)
    f.box(x,y+.624,-.61,.419,.079,1.604,sand)
    f.box(x,y+.456,-.61,.411,.057,1.604,reed)
  }
  leanTo(f,-1.538,1.538,centre-.041,.391,50.754,50.361,0x84634d,reed)
  trim(f,-1.428,1.427,50.354,.18,reed,light)
  dentils(f,-1.352,1.363,50.189,.213,.228)
  if(f.detail)f.b.at(...f.xyz(-5.642,49.018,z+.119),-f.yaw,()=>f.b.label('25',0,0,0,.462,.317,iron,pine,'number'))
}

const sand=0xd4cbb9

export function hamurana(f,s){
  const rose=0xc49d85,ink=0x495650,y=s.floor,z=-2.629,upper=52.346,t=56.493
  const bounds=[-6.618,-15.32,6.694,z]
  const walls=body(f,bounds,y,t,rose)
  const rear=[-6.804,-23.481,-.898,-14.871]
  const service=body(f,rear,48.725,55.131,rose)
  hip(f,[-6.69,-15.53,.171,z],t+.086,59.678,slate,.024,.273)
  hip(f,[.162,-15.53,6.748,z],t+.086,59.684,slate,.024,.273)
  hip(f,rear,55.243,57.14,slate)
  chimney(f,-3.907,-8.813,57.111,61.461,.896)
  chimney(f,5.489,-10.247,56.93,61.498,1.241)
  for(const j of [1,2,3])elevation(walls[j],y,t,3.406,cream,j===2?3.412:3.902)
  for(const j of [1,2,3])elevation(service[j],48.771,55.07,3.056,cream)
  const posts=[-6.454,-3.881,-1.326,1.312,3.917,6.525]
  f.box(0,upper-.196,z*.5,13.253,.196,-z+.153,cream,sand,true)
  leanTo(f,-6.807,6.862,z-.033,.27,t+.111,55.719,slate,pine)
  f.string(-6.562,6.628,upper-.159,upper+.052,.204,ink)
  f.string(-6.67,6.71,55.537,55.616,.319,ink)
  for(let i=0;i<posts.length;i++){
    const x=posts[i],last=posts[i-1]
    post(f,x,y,upper-.106,-.016,ink,pine)
    post(f,x,upper,55.612,-.016,ink,pine)
    if(i===0)continue
    const center=(x+last)*.5
    for(const [a,t] of [[y,upper-.121],[upper,55.628]]){
      curvedLace(f,last+.113,x-.112,a,t-a,0,cream)
      if(i!==3||a===upper){
        sash(f,center,.99,a+.687,t-.524,z+.035,{colour:cream,hood:false})
        if(a===upper||i===1||i===5)parapet(f,last+.078,x-.078,a,.824,-.003,pine,.167)
      }else timberDoor(f,0,1.423,a,2.741,z+.039,0x62402e)
    }
  }
  if(f.far)return
  for(let side of [-1,1]){
    const x=side>0?6.525:-6.454
    const [g,w]=side>0?returned(f,x,0,x,z):returned(f,x,z,x,0)
    for(const [a,b] of [[y,upper-.121],[upper,55.628]]){
      parapet(g,-w+.092,w-.084,a,.822,.043,pine,.167)
      curvedLace(g,-w+.099,w-.107,a,b-a,.032,cream)
    }
  }
  if(!f.coarse){
    f.string(-6.598,6.657,upper-.216,upper-.174,.174,pine)
    f.string(-6.598,6.657,upper-.106,upper-.064,.212,pine)
    for(let i=0;i<19;i++){
      const x=-6.279+i*.697
      f.line([x,upper-.223,z],[x,upper-.223,.007],.058,cream,.106)
    }
  }
}
