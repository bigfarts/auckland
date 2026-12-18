// Hotel shoulders, lift towers, plaza returns and the old refuse
// destructor chimney visible above Victoria Park's plane trees.
// https://www.barfoot.co.nz/property/residential/auckland-city/city-centre/apartment/906717
// https://www.expedia.com/Auckland-Hotels-Hotel-Grand-Chancellor-Auckland-City.h966533.Hotel-Information
// https://travel.watch.impress.co.jp/docs/news/tabirepo/2074735.html
// https://www.thermosash.co.nz/project-gallery/office/66-wyndham-street/
// https://archello.com/project/1-albert-street
// https://www.precinct.co.nz/downtown-carpark
// https://stayviaduct.co.nz/complex/the-quays
// https://dpaarchitects.co.nz/projects/victoria-park-markets
const white=0xdcdcd4,alabaster=0xd7d1c4,slab=0xa3a6a2,shade=0x545857,grey=0x86898a
const ink=0x2c3136,frame=0x434b4f,metal=0xadb6b5
export function band(f,p,q,w,col,n,depth=w){
  if(f.far)f.strip(p,q,w,col,n)
  else f.line(p,q,w,col,depth)
}
export function cabinet(f,x,z,w,d,y,h,colour=grey){
  f.box(x,y-.072,z,w,h,d,colour,0x9a9f9c)
  f.box(x,y+h-.133,z,w+.227,.188,d+.186,metal,slab)
  const p=[x+w*.384,y+h*.53,z-d*.5-.036],q=[x-w*.384,y+h*.53,p[2]]
  band(f,p,q,h*.488,shade,[0,0,-1],.061)
}
export function fins(f,x,z,u,v,y,h,count,w,d,col){
  const dx=u-x,dz=v-z,n=[-dz,0,dx]
  for(let k=0;k<=count;k++){
    const a=x+dx*k/count,b=z+dz*k/count
    band(f,[a,y,b],[a,h,b],w,col,n,d)
  }
}
function chancellor(f){
  const edge=x=>-1.124+x*.041
  const north=[0,0,-1]
  const pt=(x,y,d=0)=>[x,y,edge(x)+d]
  const y0=6.933,pitch=2.945
  // The large north face is cantilevered over the small broken outline
  // at street level. Two continuous balcony groups share one shear wall.
  for(const [l,r] of [[.692,13.747],[30.284,77.174]]){
    const pane=(x,y)=>pt(x,y,.891)
    const top=y0+pitch*14
    f.glass(0x3a474f,1,Math.round((r-l)/2.534),14,pane(r,y0),pane(l,y0),pane(l,top),pane(r,top))
    for(let k=0;k<=14;k++){
      const h=y0+pitch*k
      band(f,pt(l,h),pt(r,h),.271,white,north,.212)
      if(k<14){
        band(f,pt(l,h+.208),pt(r,h+.208),.194,shade,north,.184)
        if(!f.far){
          f.line(pt(l,h+1.036),pt(r,h+1.036),.085,slab)
          f.face(0x848b8b,pt(r,h),pt(l,h),pt(l,h,2.84),pt(r,h,2.84))
          f.face(0x525659,pt(l,h),pt(r,h),pt(r,h,2.84),pt(l,h,2.84))
        }
      }
    }
    for(const x of [l,r]){
      band(f,pt(x,y0),pt(x,top),.617,white,north,.609)
      f.box(x,y0,edge(x)+2.75,.413,top-y0,5.7,0xc7c4bc)
    }
    if(!f.far)for(let i=1;i<=(r-l)/2.381;i++){
      const x=l+2.381*i
      f.line(pt(x,y0),pt(x,top),.044,slab)
    }
  }
  f.box(21.817,y0-.478,2.317,17.012,41.921,5.254,white,alabaster,true)
  for(let j=0;j<14;j++){
    const h=y0+.711+pitch*j
    f.face(ink,[29.96,h,-.408],[14.583,h,-.408],[14.583,h+1.531,-.408],[29.96,h+1.531,-.408])
  }
  f.box(20.39,y0-.152,-.397,2.507,41.856,.318,frame)
  f.box(20.39,y0-.152,-.593,.201,41.856,.135,white)
  f.line(pt(-.676,48.251),pt(79.511,48.251),.493,white,2.448)
  f.face(0xb8b4a9,pt(-.61,48.428),pt(-.61,48.428,5.148),pt(78.92,48.428,5.148),pt(78.92,48.428))
  const pod=(h,r)=>Array.from({length:16},(_,j)=>{
    const a=-j*Math.PI/8
    return [34.359+Math.cos(a)*7.42*r,h,17.789+Math.sin(a)*6.287*r]
  })
  f.shell(pod(48.18,1),pod(52.14,1),0xcdccc8,0xa5a4a1)
  f.shell(pod(52.121,1.07),pod(52.473,1.07),white,0xaaa9a7)
}
function marriott(f){
  const dark=0x373636
  const side=(x,a,b)=>{
    for(let j=0;j<=9;j++){
      const y=4.546+3.374*j
      band(f,[x,y,a],[x,y,b],1.218,dark,[-1,0,0],.271)
    }
    fins(f,x,a,x,b,4.114,35.093,5,.704,.415,dark)
  }
  side(3.031,51.847,82.735)
  side(14.183,.119,40.127)
  for(const x of [14.335,28.955])f.box(x,4.329,.296,.529,72.67,.918,0x677270)
  f.box(21.86,73.318,4.991,14.723,3.181,9.684,grey)
  f.box(19.256,73.332,44.013,26.41,3.516,11.783,0x707875,0x52595b)
  f.box(20.128,73.326,86.797,13.774,3.414,11.207,grey)
  cabinet(f,20.462,44.14,12.37,6.144,76.612,10.173,0x3a3c3d)
  cabinet(f,19.573,49.33,11.231,4.16,76.629,4.433)
  f.box(2.633,73.343,40.951,5.1,3.767,16.284,0x39484e)
  f.line([20.474,86.913,44.14],[20.474,88.993,44.14],.141,metal)
}
function chorus(f){
  const o=0xcdafa0
  f.box(36.281,71.041,24.85,38.593,.482,31.538,slab)
  f.box(36.782,71.451,24.918,17.317,7.361,25.383,o,0x737773)
  cabinet(f,37.081,24.7,12.298,13.194,78.76,2.208)
  for(const side of [-1,1]){
    const z=24.853+15.634*side
    fins(f,36.279+18.724*side,z,36.279-18.724*side,z,12.48,71.29,7,1.138,.252,o)
    const x=36.279+19.233*side
    fins(f,x,24.853-15.098*side,x,24.853+15.098*side,12.48,71.29,6,1.107,.227,o)
  }
  for(const y of [58.675,59.224,70.882]){
    f.line([16.899,y,9.296],[55.543,y,9.296],.316,white,.381)
    f.line([16.986,y,9.296],[16.986,y,40.667],.316,white,.392)
  }
  cabinet(f,46.983,60.224,20.694,13.544,54.922,4.832,0xa59a91)
  cabinet(f,17.012,66.057,8.969,7.958,42.361,1.569)
}
function plaza(f){
  const rim=(y,a=1)=>Array.from({length:22},(_,i)=>{
    const phi=i*Math.PI/11
    const x=24.31*Math.cos(phi)*a
    return [39.73+x,y,9.847-7.542*a*Math.sin(phi)+x*.065]
  })
  const start=rim(4.413,1.012),top=rim(74,1.012)
  for(let i=0;i<22;i++){
    const j=(i+1)%22
    const p=start[i],q=start[j]
    const n=[p[2]-q[2],0,q[0]-p[0]]
    band(f,p,top[i],.419,0xe5dacb,n,.322)
    if(Math.hypot(p[0]-q[0],p[2]-q[2])>3.84){
      const x=(p[0]+q[0])*.5,z=(p[2]+q[2])*.5
      band(f,[x,4.41,z],[x,74,z],.218,alabaster,n,.256)
    }
  }
  f.shell(rim(73.623,1.024),rim(74.573,1.023),alabaster,0x807d7c)
  f.box(39.682,74.513,9.529,16.591,1.611,7.184,0x797574)
  for(const x of [15.854,63.644])f.box(x,4.1,9.847+(x-39.73)*.065,.89,70.567,2.071,white)
}
function grand(f){
  const end=[0,0,-1],side=[-1,0,0]
  f.box(54.681,76.978,30.018,21.732,1.365,59.62,0x604e45)
  const warm=0x846258
  for(let j=0;j<9;j++){
    const z=.39+7.385*j
    band(f,[43.538,28.81,z],[43.538,77.51,z],.637,warm,side,.339)
  }
  for(const x of [44.073,53.188,64.86]){
    band(f,[x,28.81,.179],[x,77.53,.179],.956,warm,end,.385)
  }
  cabinet(f,54.188,29.792,17.848,21.488,78.203,3.317,0x564740)
}

function theQuays(f){
  const tan=0xdbd5c3
  for(const x of [5.872,24.21,52.769,80.991]){
    const top=x<26?18.151:24.471
    f.box(x,4.438,107.417,1.134,top-4.438,2.481,tan)
  }
  for(let i=0;i<6;i++){
    const y=5.012+3.212*i
    band(f,[79.737,y,57.09],[79.737,y,92.431],.494,white,[-1,0,0],1.348)
    band(f,[52.021,y,105.747],[83.211,y,105.747],.491,white,[0,0,-1],1.147)
    if(i>3)continue
    band(f,[4.189,y,83.111],[24.492,y,83.111],.412,tan,[0,0,-1],.887)
    band(f,[25.381,y,105.437],[51.983,y,105.437],.453,tan,[0,0,-1],.946)
  }
  fins(f,79.732,57.439,79.732,91.426,4.42,24.39,4,.641,.811,white)
  fins(f,82.483,105.819,52.361,105.819,4.42,24.39,4,.624,.835,white)
  f.box(95.134,24.408,108.437,12.254,.746,13.274,slab)
  cabinet(f,67.141,115.891,11.31,9.231,24.475,1.446)
  cabinet(f,15.711,110.62,7.157,8.183,17.696,3.274)
}
function downtownPark(f){
  const concrete=0xbfc0bb
  for(let j=0;j<=9;j++){
    const y=1.342+j*2.719
    band(f,[-.172,y,33.56],[-.172,y,121.539],.921,concrete,[-1,0,0],.434)
    band(f,[70.372,y,121.539],[70.372,y,33.56],.921,concrete,[1,0,0],.434)
    band(f,[70.347,y,33.458],[-.114,y,33.458],.961,concrete,[0,0,-1],.371)
  }
  f.box(42.998,38.862,18.873,34.9,1.219,10.771,0xa7aba9)
  cabinet(f,37.386,18.369,12.037,6.832,40.023,1.551)
}
function board(f){
  const ring=[[32.215,.69],[13.288,18.994],[13.288,31.101],[32.379,49.569],[45.973,49.569],[63.55,31.386],[63.55,18.788],[45.79,.69]]
  const at=(i,y,k)=>[38.9+(ring[i][0]-38.9)*k,y,25+(ring[i][1]-25)*k]
  const drum=y=>ring.map((_,i)=>at(i,y,.29))
  f.shell(drum(29.94),drum(38.63),slab,0x838988)
  for(let i=0;i<8;i++){
    const m=(i+1)%8
    const a=at(i,0,1),p=at(m,0,1),n=[a[2]-p[2],0,p[0]-a[0]]
    for(let j=1;j<=6;j++){
      const y=4.49+j*4.239
      band(f,at(i,y,1.023),at(m,y,1.023),1.134,white,n,1.148)
    }
    band(f,at(i,4.69,1.021),at(i,30.13,1.021),1.362,white,n,1.682)
  }
  cabinet(f,42.311,24.372,4.142,6.671,38.517,1.076)
}
function victoriaPark(f){
  const stack=(y,r)=>[[44.383-r,y,19.822-r],[44.383-r,y,19.822+r],[44.383+r,y,19.822+r],[44.383+r,y,19.822-r]]
  const bands=[[-.497,2.672],[4.72,2.658],[4.998,2.699],[5.324,2.491],[33.51,1.699],[33.823,1.796],[34.164,1.951],[35.62,1.932],[36.13,2.083],[36.661,2.086],[36.977,1.716],[37.268,1.714]]
  for(let i=1;i<bands.length;i++){
    const [a,r]=bands[i-1],[b,t]=bands[i]
    const col=i===4?0x9b563e:i===7?0x744333:i===11?0x51413b:0x965a41
    f.shell(stack(a,r),stack(b,t),col,i===11?0x453632:null,24)
  }
  for(const dx of [-1,1])for(const dz of [-1,1]){
    f.line([44.383+2.491*dx,5.319,19.822+2.491*dz],[44.383+1.71*dx,33.52,19.822+1.71*dz],.187,0xb87554)
  }
  const y=4.09
  for(const [x,l] of [[34.576,64.56],[101.544,69.297]]){
    f.box(x,y,9.431,l,1.291,10.116,0x995d49,0x746e67)
    f.face(0x65686a,[x+l*.5,5.384,4.378],[x-l*.5,5.384,4.378],[x-l*.5,6.716,9.332],[x+l*.5,6.716,9.332])
    f.face(0x6f7272,[x-l*.5,5.384,14.484],[x+l*.5,5.384,14.484],[x+l*.5,6.716,9.332],[x-l*.5,6.716,9.332])
  }
}
export const cityside={chancellor,marriott,chorus,plaza,grand,theQuays,downtownPark,board,victoriaPark}
