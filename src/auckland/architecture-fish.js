import {frame,word} from './architecture-frame.js'

// Sanford, Auckland Fish Market and the connected processing sheds. The
// source outline treats all 150 m of frontage as one building and closes
// the public crosswalk between the car park, market hall and Fish Lane.
// LINZ BA32 1000 3502, 2024 surface and orthophoto.
// https://www.izzard.co.nz/projects/auckland-fish-market
// https://www.wynyard-quarter.co.nz/see-and-do/auckland-fish-market/
const origin=[578.7,-1753.4,.3155],base=2.993
const stone=0xd7d5cc,white=0xe8e6de,steel=0xa8b0b0,gun=0x414549,roof=0xa3aaaa
const red=0xa65635,light=0xbdbfbc,iron=0x646b6a
const blue=0x27437b,navy=0x1e303b,tint=0x384d55,warm=0xc9b182
const pos=(x,z)=>{
  const c=Math.cos(origin[2]),s=Math.sin(origin[2])
  return [origin[0]+x*c-z*s,origin[1]+x*s+z*c]
}
const here=(b,fn)=>b.at(origin[0],base,origin[1],-origin[2],fn)
function wall(f,l,r,z,y,h,n,kind=1,colour=tint,variation=29){
  f.glass(colour,kind,n,1,[l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],variation)
}
function side(f,x,a,p,y,h,n,kind=1,colour=tint,variation=31){
  f.glass(colour,kind,n,1,[x,y,a],[x,y,p],[x,y+h,p],[x,y+h,a],variation)
}
function block(f,L,A,R,C,h,col=stone,cap=roof,y=-.418){
  f.box((L+R)*.5,y,(A+C)*.5,R-L,h-y,C-A,col,cap,y>0)
}
function curb(f,x,z,w,d,h,col=white){
  f.box(x,h-.144,z,w+.129,.186,d+.124,col,steel)
}
function lowRidge(f,L,A,R,C,h,t,col=0xbcbebd){
  const e=27
  const m=(L+R)*.5
  f.face(col,[L,h,C],[m,t,C],[m,t,A],[L,h,A],e)
  f.face(col,[m,t,C],[R,h,C],[R,h,A],[m,t,A],e)
  f.face(stone,[L,h,C],[R,h,C],[m,t,C])
  f.face(stone,[R,h,A],[L,h,A],[m,t,A])
  f.box(m,t-.034,(A+C)*.5,.321,.121,C-A+.093,steel)
}
function cover(f,x,z,w,d,h){
  f.box(x,h-.114,z,w,.13,d,0x9aaead,0xbdcbc5,true)
  if(f.coarse)return
  const n=Math.ceil(w/2.349)
  for(let j=0;j<=n;j++){
    const u=x-w*.5+w*j/n
    f.box(u,h-.159,z,.073,.199,d+.041,0x788b8c)
  }
  for(const side of [1,-1])f.box(x,h-.143,z+d*side*.5,w,.193,.087,0x8b9c97)
}
export function marketPassage(x,z,r){
  const c=Math.cos(origin[2]),s=Math.sin(origin[2])
  const u=(x-origin[0])*c+(z-origin[1])*s,v=(z-origin[1])*c-(x-origin[0])*s
  if(v<2.729-r)return true
  if(u<15.811-r&&v<18.027-r)return true
  if(u<40.03-r&&v<5.941-r)return true
  if(u>52.148+r&&u<57.993-r&&v<51.413-r)return true
  if(u>39.729+r&&u<76.588&&v>32.692+r&&v<51.413-r)return true
  if(u>32.519+r&&u<=39.895+r&&v>35.421+r&&v<43.129-r)return true
  if(u>94.395&&u<103.63&&v>82.04+r)return true
  return false
}
function sanfordFront(f){
  const L=40.211,R=76.062,A=2.819,C=32.621
  block(f,L,A,52.148,C,7.836)
  block(f,57.993,A,R,C,7.836)
  block(f,52.123,A,58.013,C,7.854,stone,roof,3.478)
  // Two roof lights and extraction plant above the market floor.
  for(const x of [58.965,72.617]){
    lowRidge(f,x-2.013,4.022,x+1.56,28.957,7.821,x>65?9.613:10.211,0xb8bfc0)
    f.box(x+.977,7.893,22.703,.738,1.226,1.077,steel,0x696f70)
  }
  f.box(64.123,7.831,16.814,1.297,1.148,22.281,0xa3a4a2)
  f.box(65.852,7.851,23.129,3.007,1.467,1.811,roof,white)
  f.box(43.029,8.131,16.475,4.579,.186,32.041,0x91908f,0xadaeaa)
  f.box(42.974,7.746,17.627,4.127,.402,29.673,0x96969a)
  for(const x of [46.911,51.217,63.13,67.73]){
    wall(f,x+1.486,x-1.486,2.744,4.292,1.979,2,0,0x536065,Math.floor(x)+1)
    if(f.coarse)continue
    f.box(x,4.233,2.718,3.193,.133,.187,white)
    for(const d of [-1.491,0,1.491])f.box(x+d,4.262,2.713,.075,2.022,.129,white)
    f.box(x,5.789,2.69,3.029,.082,.125,white)
  }
  for(const x of [54.53,57.336,60.142]){
    wall(f,x+1.19,x-1.19,2.743,4.287,2.018,2,0,0x4a5352,39)
    if(f.coarse)continue
    for(const d of [-1.199,0,1.199])f.box(x+d,4.219,2.687,.079,2.094,.143,white)
    f.box(x,5.774,2.688,2.503,.079,.154,white)
    f.box(x,4.211,2.647,2.558,.139,.237,white)
  }
  for(const x of [40.551,44.594,49.082,52.521,61.932,65.412,70.014,75.557]){
    f.box(x,-.364,2.703,.524,8.336,.607,white)
    f.box(x,-.44,2.581,.558,1.177,.513,gun)
    f.box(x,6.375,2.609,.534,.235,.528,navy)
    if(!f.far){
      f.box(x,6.686,2.574,.622,.177,.516,white)
      f.box(x,7.257,2.541,.674,.257,.632,white)
    }
  }
  f.box(57.927,7.612,2.485,27.316,.534,.598,white)
  f.box(57.927,8.126,2.398,27.711,.111,.826,0xc6c7c1)
  f.face(white,[71.526,8.119,2.376],[44.286,8.119,2.376],[57.923,9.022,2.376])
  f.face(white,[44.286,8.119,2.439],[71.526,8.119,2.439],[57.923,9.022,2.439])
  f.box(57.347,6.492,2.312,7.074,1.429,.138,blue)
  word(f,'SANFORD',[57.347,6.945,2.219],.587,5.367,white)
  f.box(57.347,8.05,2.177,1.336,1.278,.194,blue)
  f.box(42.539,4.678,2.465,3.15,2.883,.133,0x263038)
  word(f,'SANFORD',[42.539,6.413,2.372],.376,2.616,warm)
  word(f,'SONS',[42.539,5.598,2.373],.368,1.656,warm)
  cover(f,58.163,1.533,35.876,2.674,3.239)
  for(const [x,u]of [[41.083,48.725],[49.407,51.964],[58.224,61.614],[62.324,69.731],[70.413,75.186]]){
    wall(f,u,x,2.694,.031,3.091,Math.round((u-x)/1.334),x>45?17:18,0x304147,Math.floor(x))
    if(!f.far)f.box((x+u)*.5,-.347,2.586,u-x,.624,.161,gun)
  }
  if(!f.far){
    for(let j=0;j<12;j++){
      const q=k=>[57.347+.481*Math.cos(k*Math.PI/6),8.671+.481*Math.sin(k*Math.PI/6),2.049]
      f.line(q(j),q(j+1),.047,white)
    }
    f.line([57.027,8.785,2.037],[57.651,8.531,2.037],.055,white)
    f.line([57.021,8.5,2.037],[57.656,8.778,2.037],.051,white)
    for(const x of [49.021,52.339,58.189,65.377,70.027]){
      f.line([x,4.596,2.358],[x,3.175,.285],.041,steel)
      f.box(x,2.683,2.286,.184,.251,.167,navy)
      f.box(x,2.424,2.254,.157,.244,.173,0xffe6b6)
    }
  }
}


// The offices face both Jellicoe Street and the original market car park.
// Pairs of six-light casements and illustrated friezes sit between piers.
function fishBand(f,x,y,z,k){
  const a=k<0?-1:1
  const col=k<0?0x7a8682:0x52615e
  f.face(col,[x-.645,y,z],[x,y-.218,z],[x+.714,y,z],[x,y+.173,z])
  f.face(col,[x-.71*a,y,z],[x-.952*a,y-.19*a,z],[x-.952*a,y+.19*a,z])
}
function office(f){
  const L=15.82,R=39.754,A=6.103,C=35.237
  block(f,L,A,R,C,11.851,0xd5d2c6,0x888c8b)
  block(f,.102,18.118,L+.056,35.18,7.721,0xc9c7bc)
  f.box(7.948,5.639,14.133,15.733,.279,7.943,stone,0xabb4b2,true)
  for(const u of [.235,4.279,8.319,12.599,15.737])f.box(u,-.49,10.319,.209,6.181,.263,0xb2b1ab)
  f.box(7.938,5.611,10.252,15.958,.478,.23,stone)
  const ridge=[[27.882,13.861,17.331],[27.882,13.861,24.116]]
  f.face(0xbebfbd,[L,11.86,A],[L,11.86,C],ridge[1],ridge[0],27)
  f.face(0xb4b5b2,[R,11.86,C],[R,11.86,A],ridge[0],ridge[1],27)
  f.face(0xbfbcb4,[R,11.86,A],[L,11.86,A],ridge[0])
  f.face(0xb7bab8,[L,11.86,C],[R,11.86,C],ridge[1])
  f.box(28.291,12.732,20.732,6.006,1.461,10.29,steel,0xa2a5a1)
  f.box(26.744,13.899,29.32,5.893,.299,4.331,gun)
  f.box(26.744,12.106,29.32,5.641,1.842,4.299,stone)
  for(const x of [24.766,27.099]){
    f.box(x,14.086,28.417,1.417,.736,1.685,steel,roof)
    f.box(x,14.792,28.41,1.164,.079,1.129,gun)
  }
  curb(f,27.776,20.666,24.122,29.352,11.91)
  cover(f,27.859,4.572,24.512,3.207,3.188)
  cover(f,19.866,36.017,39.895,1.879,3.352)
  for(const s of [-1,1]){
    const z=s>0?C:A
    for(const y of [3.507,10.704,11.671])f.box(27.793,y,z,24.265,.214,.307,white)
    const n=5
    for(let j=0;j<n;j++){
      const x=L+(R-L)*(j+.5)/n
      const q=2.028*s
      for(const y of [4.216,8.101]){
        wall(f,x-q,x+q,z+.047*s,y,2.002,4,0,0x50585b,31+j)
        if(f.coarse)continue
        for(const d of [-1,0,1])f.box(x+2.048*d,y-.001,z+.073*s,.084,2.059,.151,gun)
        f.box(x,y+1.414,z+.092*s,4.17,.072,.115,gun)
        f.box(x,y-.084,z+.057*s,4.328,.133,.232,white)
      }
      wall(f,x-q,x+q,z+.081*s,.074,3.011,3,s>0?17:21,0x33423f,j)
      if(f.far)continue
      f.box(x,6.48,z+.051*s,4.089,1.29,.076,white)
      if(s>0)for(const d of [-1,1])fishBand(f,x+d*.955,7.09,z+.093,d)
    }
    word(f,'AUCKLAND FISH MARKET',[27.757,10.975,z+.169*s],.549,17.715,navy,[s,0])
  }
  for(const [x,a,p]of [[L,6.44,18.102],[R,34.996,6.395],[.069,18.279,35.011]]){
    for(const y of [4.064,8.219]){
      if(y>8&&x<L)continue
      side(f,x,a,p,y,2.042,Math.round(Math.abs(a-p)/1.267),4,gun)
    }
    side(f,x,a,p,.331,2.764,Math.round(Math.abs(a-p)/1.561),16,0x454742)
  }
  for(let j=0;j<4;j++){
    const x=1.983+3.91*j
    wall(f,x-1.617,x+1.617,35.226,4.02,1.787,3,0)
    wall(f,x-1.657,x+1.657,35.225,.137,2.816,2,16,0x2d3d46)
    f.box(x,6.216,35.201,3.266,1.058,.081,0xd7d6ca)
    if(!f.far)fishBand(f,x,6.706,35.278,j%2?1:-1)
  }
  // A steel stair to the upper offices. Its turn sits outside the
  // covered pedestrian route that leads east through the food court.
  if(f.coarse)return
  for(let i=0;i<26;i++){
    const x=37.139-.266*i,y=4.049+.157*i
    f.box(x,y,35.932,.283,.061,1.232,steel)
    if(!(i%3))f.box(x,y,36.514,.051,1.016,.051,gun)
  }
  for(const v of [35.441,36.515]){
    f.line([37.291,3.957,v],[30.153,8.047,v],.174,gun,.081)
    f.line([37.291,4.997,v],[30.153,9.087,v],.068,gun)
  }
  for(const x of [29.169,38.089])f.box(x,x>30?3.868:7.918,35.918,2.101,.159,1.291,steel,steel,true)
}
function loading(f,L,R,z,h){
  const m=(L+R)*.5,w=R-L
  f.box(m,-.377,z,w,h+.377,.174,gun)
  f.box(m,.036,z+.111,w-.414,h-.281,.096,0x838887)
  f.box(m,h-.183,z+.142,w+.125,.288,.461,steel)
  for(const x of [L+.097,R-.097]){
    f.box(x,-.067,z+.063,.241,h,.401,iron)
    if(!f.far)f.box(x,.214,z+.261,.131,.962,.107,0xb38938)
  }
  if(f.coarse)return
  for(let y=.492;y<h-.438;y+=.284)f.strip([L+.172,y,z+.174],[R-.172,y,z+.174],.029,gun,[0,0,1])
}
function coldRooms(f){
  block(f,32.526,51.457,70.62,104.412,7.889,0xbdbbb2)
  block(f,70.624,56.012,129.276,81.872,7.78,0xc6c6c1)
  block(f,128.589,56.101,149.538,106.156,7.824,0xb9baba)
  block(f,116.184,97.115,128.612,104.884,14.973,stone,light)
  block(f,25.334,99.588,32.484,104.032,6.898,0x858786,steel)
  f.box(52.076,7.803,78.462,16.211,2.989,43.553,iron,0xb1b3b0)
  for(const x of [43.899,60.223])f.box(x,10.693,78.408,.194,.224,43.918,steel)
  for(const d of [-1,1]){
    const x=52.017+19.627*d,y=52.017+8.224*d
    const a=[x,7.908,51.576],p=[x,7.908,104.239]
    const q=[y,10.842,98.923],r=[y,10.842,57.641]
    if(d<0)f.face(light,a,p,q,r,27)
    else f.face(steel,p,a,r,q,27)
    const v=77.958+d*26.448,u=78.267+d*20.645
    const l=[32.414,7.906,v],k=[71.613,7.906,v]
    const t=[60.241,10.829,u],b=[43.775,10.829,u]
    if(d<0)f.face(light,k,l,b,t,27)
    else f.face(light,l,k,t,b,27)
  }
  const a=56.081,u=67.613,v=81.774
  f.face(0xb2b4b3,[128.613,7.815,a],[70.601,7.815,a],[70.601,9.335,u],[128.613,9.335,u],27)
  f.face(0xa1a7a9,[70.601,7.815,v],[128.613,7.815,v],[128.613,9.335,u],[70.601,9.335,u],27)
  f.box(99.493,9.199,67.622,58.067,.213,.329,steel)
  block(f,125.837,64.859,140.128,71.056,9.229,light,stone,7.83)
  f.box(134.603,10.117,75.453,3.775,2.382,7.443,roof,light)
  f.box(134.664,7.815,75.453,3.537,2.607,7.379,gun)
  f.box(139.362,7.771,89.971,20.159,.174,31.718,light)
  for(const x of [38.543,47.154,64.976,74.315,86.168,102.791,113.452,119.889]){
    const v=x<67?77.374:71.281
    const top=x<67?(x>43&&x<61?10.818:9.741):9.018
    f.box(x,top-.721,v,.588,1.711,.569,steel)
    f.box(x,top+.912,v,.86,.146,.841,0xc3c3bf)
  }
  for(const x of [35.608,43.825,52.258,61.851])loading(f,x-2.974,x+2.994,104.466,4.678)
  for(const x of [78.334,85.232,91.618,106.128,113.371,121.666])loading(f,x-2.66,x+2.66,81.891,4.63)
  f.box(99.147,4.561,83.761,9.26,.239,3.732,iron,steel,true)
  word(f,'INWARDS',[85.187,5.076,82.004],.516,3.979,navy,[1,0])
  word(f,'OUTWARDS',[91.789,5.076,82.004],.516,4.539,navy,[1,0])
  f.box(122.291,10.382,104.867,10.803,2.014,.216,blue)
  word(f,'SANFORD',[122.291,10.922,105.041],.954,7.293,white,[1,0])
  for(let j=0;j<4;j++)wall(f,129.282+j*4.784,133.189+j*4.784,106.207,4.047,2.616,3)
  if(f.coarse)return
  for(const x of [72.588,81.626,88.329,103.129,111.24,124.937]){
    f.box(x,.326,82.117,.22,7.489,.216,steel)
    f.box(x,.124,82.127,.297,1.346,.271,gun)
  }
  for(const x of [75.933,84.676,91.229,105.912,118.452,128.172]){
    f.box(x,5.849,82.193,.725,.153,.686,gun)
    f.box(x,5.781,82.546,.681,.086,.023,white)
  }
  for(let u=32.844;u<70.529;u+=1.617)f.box(u,.188,104.466,.082,7.61,.096,steel)
  for(let i=0;i<18;i++)f.box(128.886,8.05,74.286+i*.357,.226,1.083,.153,light)
}



// The original market's aisle under the long Sanford block is illuminated
// by a row of fluorescent diffusers. Keep the stone floor attached to the
// same varying survey elevation used by the pedestrian controller.
function terrazzo(b){
  const n=b.level?4:9,m=b.level?18:44
  const point=(i,j)=>{
    const x=52.107+5.94*i/n,z=2.718+29.994*j/m
    return [x,b.ground(...pos(x,z))-base+.165,z]
  }
  const uv=p=>[p[0]-55.049+128,p[2]-4.146]
  let row=Array.from({length:n+1},(_,i)=>point(i,0))
  for(let j=1;j<=m;j++){
    const next=Array.from({length:n+1},(_,i)=>point(i,j))
    for(let i=0;i<n;i++){
      const pts=[row[i],next[i],next[i+1],row[i+1]]
      b.face('archAisle',0xbeb5a8,...pts,pts.flatMap(uv))
    }
    row=next
  }
}
function ricePaper(b,x,y,z,j){
  const amber=j%5<3
  const r=(amber?.268:.225)+.067*Math.sin(14.492*j)
  const colour=(power)=>({isColor:true,r:power*1.69,g:power*(amber?.682:.162),b:power*(amber?.144:.051)})
  for(let i=0;i<5;i++){
    const theta=k=>.428+2.286*k/5
    const p=k=>[x,y-r*Math.cos(theta(k)),z]
    b.pipe(p(i),p(i+1),r*Math.sin(theta(i)),colour(i===2?1.04:i===0||i===4?.517:.813),
      'archLantern',r*Math.sin(theta(i+1)),9,false)
  }
  b.pipe([x,y-r*.927,z],[x,y-r*.889,z],r*.416,gun,'paint',r*.434,9)
  b.pipe([x,y-r*.949,z],[x,y-r*.921,z],r*.336,white,'fluoro',r*.352,8)
}
function parasol(b,x,z,shade){
  const ground=b.ground(...pos(x,z))-base+.132
  b.at(x,ground,z,0,()=>{
    b.pipe([0,.701,0],[0,2.883,0],.038,0xb29d77,'paint',.035,7)
    const a=[0,2.831,0]
    const p=i=>[1.741*Math.cos(i*Math.PI/4),2.194,-1.741*Math.sin(i*Math.PI/4)]
    for(let i=0;i<8;i++){
      const r=p(i),s=p(i+1),v=r.slice(),w=s.slice()
      v[1]-=.172;w[1]-=.172
      b.face('paint',shade,a,r,s)
      b.face('paint',0xe9daba,a,s,r)
      b.face('paint',shade,r,v,w,s)
      b.face('paint',0xdbc9a8,s,w,v,r)
      if(!b.level)b.line(0,2.786,0,r[0],2.182,r[2],.022,.022,gun)
    }
    b.pipe([0,2.788,0],[0,2.918,0],.079,shade,'paint',.053,7)
  })
}
function pot(b,x,z,seed){
  const y=b.ground(...pos(x,z))-base+.135
  b.hit(x,z,.687,.687)
  if(b.level===2)return
  const rim=0x343b38
  b.pipe([x,y-.018,z],[x,y+.537,z],.252,0x3d4140,'paint',.327,10)
  b.pipe([x,y+.511,z],[x,y+.592,z],.338,rim,'paint',.338,10)
  const n=b.level?10:21
  for(let i=0;i<n;i++){
    const a=seed+i*2.395,c=Math.cos(a),s=Math.sin(a)
    const r=.234+.251*Math.sin(a*4.219)**2
    const v=.773+.369*Math.sin(a*.818)**2
    const w=.038+.023*Math.cos(a*.361)**2
    const start=[x+.084*c,y+.538,z+.084*s]
    const end=[x+r*c,y+v-.141,z+r*s]
    const left=[x+r*c*.661+w*s,y+v,z+r*s*.661-w*c]
    const right=[x+r*c*.661-w*s,y+v,z+r*s*.661+w*c]
    const col=i%3===2?0x658046:i%3===1?0x77834a:0x506534
    b.face('paint',col,start,left,end,right)
    b.face('paint',0x516536,start,right,end,left)
  }
}

// Daylit public aisle. Displays sit inside the glazing at eye height,
// below a lower board ceiling. The passage continues under the roof of
// the courtyard between the market hall and the old auction rooms.
function hall(f,b){
  for(const t of [-1,1]){
    const x=t<0?52.148:57.993
    const v=t<0?32.616:2.831,u=35.443-v
    side(f,x-t*.011,v,u,.489,2.211,13,17,0x466062,t<0?35:21)
    f.box(x-t*.108,2.734,17.715,.281,.683,29.723,0x353432)
    f.box(x-t*.117,-.293,17.715,.298,.849,29.703,0x4c4641)
    for(let j=0;j<5;j++)f.box(x-t*.189,-.167,3.084+7.292*j,.376,3.621,.228,white)
  }
  for(const z of [2.824,32.639]){
    const s=z>10?1:-1
    f.box(55.074,2.791,z,5.951,.619,.197,0x424847)
    if(z>10)word(f,'AUCKLAND FISH MARKET',[55.083,2.918,z+.141],.272,4.461,white,[1,0])
    for(const x of [53.387,56.879])f.box(x,.061,z,.113,2.781,.129,steel)
    if(f.far)continue
    const position=(x,y)=>[x,base+y,z+s*.079]
    for(const x of [52.364,56.88]){
      const l=position(x,.088),r=position(x+1.046,.088),t=position(x+1.046,2.726),u=position(x,2.726)
      b.face('paua',0x7f9197,pos3(l),pos3(r),pos3(t),pos3(u))
    }
  }
  if(f.far)return
  here(b,()=>{
    if(!f.coarse)terrazzo(b)
    for(let j=0;j<8;j++){
      const z=4.146+3.721*j
      b.box(55.049,3.364,z,4.949,.166,.244,0x433832)
      b.box(55.046,3.229,z,2.673,.072,.109,0xffeece,'fluoro')
      if(!j||j===7)continue
      for(const x of [52.702,57.426]){
        const t=x>55?-1:1
        b.box(x,.394,z,.831,1.083,3.386,0x766152,'archAisle',.278)
        b.box(x,.936,z,.911,.091,3.424,steel,'metal')
        b.box(x,1.031,z,.771,.107,3.357,0xe3e5e2,'archAisle')
        b.face('screenGlass',0xb5c1c9,[x+t*.478,.97,z-1.708],[x+t*.478,.97,z+1.708],
          [x+t*.319,1.57,z+1.708],[x+t*.319,1.57,z-1.708])
        b.box(x+t*.314,1.575,z,.044,.039,3.477,steel,'metal')
        b.hit(x,z,.92,3.439)
        if(f.coarse)continue
        for(let n=0;n<7;n++){
          const k=z-1.381+n*.453
          const col=[0xe39d74,0x8d999c,0xbaa797,0xac9381][(n+j+(t<0?1:0))%4]
          b.box(x,1.097,k,.667,.063,.393,col,'archAisle')
          b.box(x+t*.227,1.205,k,.031,.165,.229,gun)
          b.box(x+t*.246,1.257,k,.014,.022,.132,white,'archAisle')
        }
      }
    }
    b.at(55.082,3.016,2.678,Math.PI,()=>b.label('22 JELLICOE STREET',0,0,.058,3.898,.467,white,0x364144,'shop'))
  })
}
function pos3([x,y,z]){
  const [u,v]=pos(x,z)
  return [u,y,v]
}
function table(b,x,z,w,colour){
  const y=b.ground(...pos(x,z))-base+.126
  b.at(x,y,z,0,()=>{
    b.box(0,.721,0,w,.064,.746,colour)
    b.hit(0,0,w+.09,1.651)
    if(b.level===2){
      b.box(0,.347,0,w*.653,.734,.411,gun)
      return
    }
    for(const a of [-1,1]){
      b.box(a*(w*.5-.175),.353,0,.065,.709,.686,gun)
      b.box(0,.423,.632*a,w,.084,.352,colour)
      for(const side of [-1,1])b.box(side*(w*.5-.241),.213,.632*a,.07,.424,.312,gun)
    }
  })
}
function courtyard(b,f){
  const L=40.441,R=71.565,A=32.211,C=51.702
  for(const [a,p]of [[L,52.068],[58.061,75.943]]){
    wall(f,a,p,32.707,.046,2.852,Math.round((p-a)/1.497),a<50?19:17,tint,21)
    wall(f,a,p,32.701,3.791,2.977,Math.round((p-a)/1.67),4)
  }
  for(const [l,r,k]of [[40.527,49.173,18],[49.211,58.494,19],[58.531,64.275,17],[64.319,70.578,18]]){
    wall(f,r,l,51.374,.061,3.318,Math.round((r-l)/1.483),k,tint,Math.floor(l))
  }
  wall(f,70.582,40.946,51.382,4.33,2.716,15,2)
  side(f,76.114,32.583,2.864,.092,3.037,17,16,tint,23)
  side(f,76.121,32.551,2.912,4.112,2.249,14,4,0x485456)
  const roofY=z=>8.437-Math.abs(z-41.866)*.079
  for(const [a,p]of [[A,41.866],[41.866,C]]){
    const q=[[L,roofY(p),p],[R,roofY(p),p],[R,roofY(a),a],[L,roofY(a),a]]
    if(f.far)f.face(0x91a6ae,...q,25)
    else here(b,()=>b.face('screenGlass',0x98aaba,...q))
  }
  for(let i=0;i<=5;i++){
    const x=L+(R-L)*i/5
    for(const z of [A,C])f.line([x,roofY(z),z],[x,roofY(41.866),41.866],.181,white)
    if(f.coarse)continue
    f.line([x,6.514,A],[x,6.514,C],.137,red)
    for(let j=0;j<=6;j++){
      const z=A+(C-A)*j/6
      f.line([x,6.527,z],[x,roofY(z),z],.091,white)
      if(j)f.line([x,6.527,z-(C-A)/6],[x,roofY(z),z],.079,white)
    }
    for(const z of [33.133,51.086])f.box(x,-.398,z,.163,7.924,.168,red)
  }
  for(let j=0;j<=9;j++){
    const z=A+(C-A)*j/9
    f.box((L+R)*.5,roofY(z)-.032,z,R-L,.106,.108,white)
  }
  f.box(73.817,6.148,42.06,4.517,1.582,19.291,light,roof,true)
  f.box(41.746,3.156,41.284,4.207,.154,17.461,steel,light,true)
  if(f.far)return
  const g=0x232a2d
  f.box(55.118,3.638,51.161,31.697,.543,.389,g)
  f.box(64.642,3.362,32.904,12.788,.738,.446,navy)
  f.box(46.067,3.362,32.904,11.587,.738,.446,gun)
  here(b,()=>{
    for(const [x,z,name,w,col,dir] of [[64.594,33.134,'SANFORD AND SONS',5.384,navy,0],
      [46.134,33.147,'SEAFOOD PARADISE',4.603,gun,0],[56.486,50.941,'AUCKLAND FISH MARKET',7.591,g,Math.PI]]){
      b.at(x,3.745,z,dir,()=>b.label(name,0,0,.037,w,.538,white,col,'shop'))
    }
    for(const z of [35.687,43.386,47.423])for(let i=0;i<5;i++){
      if(i===2||i===0&&z<38)continue
      const x=45.644+5.015*i
      table(b,x,z,i===4?2.12:2.874,i%2?0xa77656:0xbd956d)
      if((i===1||i===4)&&z>39&&z<45||i===3&&z<38)parasol(b,x,z,0xeae3cf)
    }
    for(const [x,z]of [[44.629,33.775],[50.804,33.777],[58.727,33.773],[68.926,33.77],[44.972,50.642],[67.063,50.545]])pot(b,x,z,x*.521)
    if(f.coarse)return
    for(let i=0;i<3;i++){
      const z=36.114+5.077*i
      b.line(42.349,5.893,z,69.347,5.893,z,.038,.042,gun)
      for(let j=0;j<9;j++){
        const x=43.724+j*3.032,y=3.748+.493*Math.sin(i+j*4.67)
        b.line(x,y,z,x,5.892,z,.023,.025,g)
        if(b.level===2)continue
        ricePaper(b,x,y,z,j+i*11)
      }
    }
  })
}
export function fishMarket(b){
  const f=frame(b,origin,base)
  office(f)
  if(!f.far)here(b,()=>{
    for(const x of [51.992,58.572])pot(b,x,1.863,x*.811)
    for(const x of [.235,4.279,8.319,12.599,15.737])b.hit(x,10.319,.235,.313)
    for(const x of [53.387,56.879])for(const z of [2.824,32.639])b.hit(x,z,.145,.156)
  })
  sanfordFront(f)
  coldRooms(f)
  hall(f,b)
  courtyard(b,f)
}
