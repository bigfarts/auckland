// The Landings and the shorter Beach Road blocks stand across the old
// rail yard. The 1 m roof survey distinguishes penthouses from the main
// slabs. Bay positions, fins and railings follow the visible elevations.
// https://commons.wikimedia.org/wiki/File:Auckland_skyline_PA01.jpg
import {side,service} from './architecture-anzac.js'

const cream=0xd7d7cd,white=0xe2e3dd,linen=0xc7c6bc
const silver=0xb1b8b7,ash=0x9c9e99,dark=0x34393f,light=0x848787
const corners=(l,a,r,b)=>[[l,b],[r,b],[r,a],[l,a]]
function slab(f,l,a,r,b,y,col){
  f.face(col,[l,y,b],[r,y,b],[r,y,a],[l,y,a])
}
function deck(f,l,a,r,b,y,h,col,roof){
  f.box((l+r)/2,y,(a+b)/2,r-l,h,b-a,col,roof)
}
function walls(f,ring,fn){
  for(let i=0;i<ring.length;i++)fn(side(f,ring[i],ring[(i+1)%ring.length]),i)
}

// Modelled parapets and balcony rails read at street level. Reduce the
// rails to a tinted balustrade and one continuous top rail at distance.
function rail(f,e,l,r,y,d=1.093){
  e.lip(l,r,y-.181,y+.044,d+.052,cream,ash)
  e.skin(l,r,y+.095,y+.944,0x7a8b90,d,25)
  e.trim(l,r,y+.948,y+1.042,silver,d+.04)
  if(f.coarse)return
  const n=Math.ceil((r-l)/1.392)
  for(let j=0;j<=n;j++){
    const s=l+(r-l)*j/n
    f.line(e.pt(s,y+.024,d),e.pt(s,y+.984,d),.057,steel)
  }
  for(const x of [l,r])f.line(e.pt(x,y+1.016,0),e.pt(x,y+1.016,d),.067,silver)
}
const steel=0x888f91
function drain(f,e,x,y,h){
  if(f.far){
    e.trim(x-.074,x+.075,y,h,light,.167)
    return
  }
  f.line(e.pt(x,y,.093),e.pt(x,h,.093),.119,silver)
  for(let v=y+.936;v<h-.107;v+=2.94){
    e.lip(x-.099,x+.099,v,v+.066,.196,steel)
  }
}
function joinery(f,e,a,b,y,h,n,bays,c,col=cream){
  if(b-a<.3)return
  e.glass(a,b,y,h,col,bays,n,6)
  if(b-a>3.31){
    for(let j=1;j<n;j++){
      const t=y+(h-y)*j/n
      e.trim(a,b,t-.048,t+.042,c,.063)
    }
  }
}
function landings(f){
  const low=4.237,head=23.46,high=29.087
  const ring=[[5.836,19.73],[38.761,20.207],[38.75,21.426],[49.189,21.58],
    [49.241,19.791],[54.639,19.879],[54.719,21.507],[65.21,21.605],
    [65.378,.698],[6.123,.029]]
  walls(f,ring,(e,i)=>{
    if(i===7){
      const cuts=[0,4.971,8.768,12.983,16.459,e.w]
      const spans=[2.381,.889,2.164,1.856,2.931]
      e.skin(0,e.w,low,head,white,0,22)
      for(let j=0;j<5;j++){
        const mid=(cuts[j]+cuts[j+1])/2,half=spans[j]*.5
        const l=mid-half,r=mid+half
        e.glass(l,r,low,head,0x303a40,j===1?1:j===4?3:2,7,1,.114)
        for(let k=0;k<7;k++){
          const y=low+(head-low)*k/7
          e.trim(l,r,y-.009,y+.763,cream,.147)
          e.trim(l,r,y+1.926,y+2.793,white,.156)
        }
        if(j===0||j===3)e.trim(cuts[j+1]-.073,cuts[j+1]+.073,low,head,silver,.132)
      }
      for(let k=1;k<=7;k++){
        const y=low+(head-low)*k/7
        e.trim(0,e.w,y-.147,y-.041,0xc5c6c3,.194)
      }
      const topglass=0x454f52
      e.glass(0,e.w,head-.025,high,topglass,19,2,0)
      for(let k=0;k<=19;k++){
        const x=e.w*k/19
        e.trim(x-.045,x+.045,head-.041,high,silver,.144)
      }
      e.lip(-.121,e.w+.121,high-.051,high+.306,.943,pearl,ash)
      return
    }
    if(e.w<2.24)e.skin(0,e.w,low,high,linen)
    else{
      const bays=Math.max(2,Math.round(e.w/3.591))
      joinery(f,e,0,e.w,low,head,7,bays,0xb5bab8)
      e.glass(0,e.w,head,high,0xd9d9d3,bays,2,5)
      if(i===8||i===0){
        for(let j=2;j<bays;j+=4){
          const l=(j-1.28)*e.w/bays,r=Math.min(e.w-.035,(j+.72)*e.w/bays)
          for(let k=1;k<=7;k++)rail(f,e,l,r,low+k*(head-low)/7,.739)
        }
      }
      if(i===0||i===8||i===9)drain(f,e,.309,low,high)
    }
    e.lip(0,e.w,high-.183,high+.15,.291,cream,silver)
  })
  const roof=(x,z,y)=>[x,y,z+.0081*(x-5.96)]
  for(const [a,b,y,h] of [[-.307,9.794,high+.154,30.213],[9.794,20.153,30.213,high+.154]]){
    f.face(silver,roof(5.638,b,h),roof(65.913,b,h),roof(65.913,a,y),roof(5.638,a,y))
    for(const x of [5.638,65.913]){
      f.face(cream,roof(x,a,high-.137),roof(x,b,high-.137),roof(x,b,h),roof(x,a,y))
    }
  }
  for(const [l,r] of [[38.629,49.302],[54.561,65.339]]){
    deck(f,l,19.695,r,21.802,high-.046,.204,cream,ash)
  }
  service(f,20.197,9.027,30.037,4.26,2.87,.858,silver)
  service(f,36.331,9.254,30.111,3.577,1.91,.606,ash)
}
const pearl=0xdddeda
function courtyard(f){
  const ring=[[.06,15.63],[1.72,15.607],[1.74,18.079],[22.47,18.124],[22.539,26.753],
    [37.823,26.682],[37.753,19.706],[55.479,19.808],[55.517,18.562],[62.35,18.492],
    [62.318,23.711],[71.431,23.673],[71.315,.061],[26.332,.04],[26.252,6.014],
    [1.87,6.043],[1.708,10.704],[.042,10.672]]
  const y=4.214,h=17.57,t=20.464
  walls(f,ring,(e,i)=>{
    const bays=Math.max(1,Math.round(e.w/3.634))
    if(e.w>3){
      joinery(f,e,0,e.w,y,h,5,bays,0xb5b6b1,i%2===0?cream:linen)
      if(i===4||i===10||i===11||i===2||i===6){
        const a=i===11?2.76:e.w*.304,r=i===11?9.31:e.w*.71
        for(let j=1;j<5;j++)rail(f,e,a,r,y+j*(h-y)*.2,.706)
      }
      if(i===2||i===4||i===6||i===11)drain(f,e,.216,y,h)
    }else e.skin(0,e.w,y,h,cream,0,22)
    e.lip(-.075,e.w+.062,h-.113,h+.147,.339,cream,ash)
  })
  slab(f,1.731,6.038,62.183,18.064,h,ash)
  slab(f,26.287,.035,71.331,18.559,h+.013,ash)
  slab(f,22.536,17.908,37.81,26.72,h+.008,ash)
  slab(f,37.81,17.91,55.502,19.746,h+.009,ash)
  slab(f,62.32,18.202,71.336,23.676,h+.024,ash)
  slab(f,.043,10.697,1.745,15.616,h+.009,ash)
  const upper=[[2.112,17.996],[22.47,17.963],[22.529,24.884],[37.842,24.907],[37.834,19.723],
    [55.133,19.73],[55.192,17.994],[67.763,17.911],[67.792,7.761],[2.164,7.81]]
  walls(f,upper,(e,i)=>{
    if(e.w<2.091)e.skin(0,e.w,h-.041,t,linen)
    else{
      const count=Math.round(e.w/3.733)
      e.glass(0,e.w,h-.055,t,cream,Math.max(1,count),1,6)
      if(i===0||i===2||i===4){
        const x=e.w*.664
        rail(f,e,x-1.736,x+1.89,h+.041,.87)
      }
    }
    e.lip(0,e.w,t-.016,t+.209,.289,cream,steel)
  })
  deck(f,2.06,7.688,67.829,18.077,t,.152,silver,ash)
  deck(f,22.426,17.958,37.94,24.959,t-.016,.166,cream,silver)
  deck(f,37.93,17.949,55.217,19.689,t-.012,.155,cream,ash)
  const l=2.186,r=51.973,a=8.182,b=17.881,k=23.283
  walls(f,corners(l,a,r,b),e=>{
    e.glass(0,e.w,t+.042,k,linen,Math.max(2,Math.round(e.w/4.207)),1,6)
    e.lip(-.041,e.w+.118,k-.143,k+.118,.391,cream,steel)
  })
  slab(f,l-.264,a-.238,r+.272,b+.269,k+.091,ash)
  for(const x of [12.01,39.406,49.243]){
    f.line([x,k,15.009],[x,k+1.823,15.011],.065,silver)
    f.line([x-.632,k+1.65,15.009],[x+.63,k+1.65,15.011],.059,silver)
  }
}

// Repeated balcony slabs on the waterfront apartment elevations. Two or
// three vertices define one continuous rail in the horizon, but the end
// returns and standards are modelled individually in a walking view.
function stack(f,e,l,r,y,h,n,col=cream,d=.756){
  for(let j=0;j<n;j++){
    const t=y+j*(h-y)/n
    if(f.coarse){
      e.trim(l,r,t-.081,t+.333,col,d)
      e.skin(l,r,t+.334,t+1.093,steel,d*.914,25)
      e.trim(l,r,t+1.068,t+1.141,col,d+.06)
    }else rail(f,e,l,r,t,d)
  }
}
function eighty(f){
  // The core projects on the south return. Uphill facing panels are
  // windowless, unlike the white side wings.
  const low=13.625,h=50.77
  const flank=side(f,[7.565,59.807],[28.302,59.807])
  flank.skin(5.416,16.082,low,h,0x8c9297,2.109,22)
  for(const [u,v] of [[.245,4.884],[16.767,20.571]]){
    flank.glass(u,v,low,h,pearl,1,12,6,.163)
    flank.lip(v-.395,v,low,h+.314,.273,light)
  }
  const tower=side(f,[28.431,59.815],[28.431,39.413])
  for(const x of [0,6.117,12.253,18.493]){
    tower.lip(x,x+.202,low,h+.138,.387,cream)
  }
  tower.glass(.207,6.093,low,h,pearl,1,12,6,.137)
  tower.glass(6.367,18.436,low,h,white,4,12,6,.137)
  for(let j=0;j<12;j++){
    const y=low+j*(h-low)/12
    tower.trim(.305,20.314,y-.018,y+.083,0xc5c8c6,.267)
  }
  stack(f,tower,12.534,18.434,low,h,12,pearl,.612)
  f.box(17.741,h-.116,49.659,21.566,.359,21.077,pearl,ash)
  f.box(18.307,h-.107,60.643,10.79,.361,2.878,cream,silver)
  service(f,13.281,50.616,h+.219,7.238,10.326,.767,ash)
  f.mast(25.031,h+.256,44.869,1.913)
}
function connect(f){
  const y=5.124,h=52.873
  const south=side(f,[1.308,22.681],[23.427,22.684])
  const east=side(f,[23.427,22.684],[23.39,.636])
  south.skin(2.741,21.926,y,h,0xa6acac,.211,22)
  for(let n=0;n<=5;n++){
    const a=2.61+n*3.855
    south.trim(a-.156,a+.147,y,h,cream,.392)
  }
  for(let n=0;n<15;n++){
    const t=y+n*(h-y)/15
    south.trim(.178,south.w,t-.122,t+.109,cream,.431)
  }
  east.glass(.067,east.w-.098,y,h,0x70787b,6,15,5)
  for(let n=0;n<7;n++){
    const x=.156+n*3.592
    east.lip(x-.138,x+.157,y,h+.512,.464,light,silver)
  }
  east.skin(10.727,21.614,y,39.019,0xaeb5b3,.336,22)
  for(let j=0;j<11;j++){
    const t=y+j*3.086
    east.trim(15.334,15.831,t+.932,t+2.31,0x3e5058,.512)
  }
  f.box(12.233,h-.061,11.643,22.418,.662,22.499,cream,0x565a5d)
  service(f,10.891,11.991,h+.551,9.1,10.105,4.171,0x675f56)
}
function jade(f){
  const y=3.612,h=31.664,wall=0x252830
  const end=side(f,[21.044,36.576],[21.018,24.617])
  end.glass(.013,end.w,y,h,0x252a2c,5,9,1,.111)
  for(let j=0;j<=4;j++){
    const x=j*end.w/4
    end.trim(x-.096,x+.096,y,h,light,.259)
  }
  const flank=side(f,[6.572,36.625],[21.056,36.625])
  flank.glass(0,flank.w,y,h,wall,4,9,6)
  for(const wallSite of [flank,end]){
    for(let j=0;j<9;j++){
      const t=y+j*(h-y)/9
      wallSite.trim(0,wallSite.w,t-.085,t+.199,wall,.317)
    }
    wallSite.lip(0,wallSite.w,h-.247,h+.411,.348,wall)
  }
  f.box(13.815,h-.221,30.613,14.506,.493,12.151,wall,light)
  service(f,16.676,27.599,h+.274,5.017,4.918,4.87,0x898b86)
  for(const u of [8.33,10.378,12.379])service(f,u,30.349,h+.254,1.802,2.613,1.72,silver)
}
function parkside(f){
  const y=18.301,h=46.737
  const south=side(f,[22.751,85.394],[38.926,85.392])
  const east=side(f,[38.926,85.392],[38.926,49.713])
  const green=0x456359
  south.skin(.141,16.16,y,h,pearl,.091,22)
  south.glass(4.389,14.433,h-12.309,h-3.049,green,6,3,0,.192)
  east.glass(.194,35.559,y,h,0xa5b3ad,9,9,5,.198)
  for(const p of [0,3.306,9.089,29.23,32.505,35.32]){
    east.lip(p-.022,p+.511,y,h+.183,.673,white)
  }
  stack(f,east,9.327,29.128,y,h,9,white,.808)
  for(const p of [1.317,4.411,25.51,30.911]){
    east.glass(p,p+2.501,h-6.412,h,green,2,2,0,.834)
    east.trim(p-.092,p+.118,h-6.412,h,steel,.911)
  }
  east.lip(.131,35.769,h-6.776,h-6.118,.902,white,cream)
  deck(f,22.595,49.594,39.61,85.514,h-.182,.577,pearl,silver)
  service(f,28.625,75.184,h+.369,7.934,8.067,.993,ash)
  service(f,29.331,55.137,h+.369,8.203,6.606,1.114,silver)
}
function statesman(f){
  const low=4.91,h=47.587
  const end=side(f,[54.297,19.21],[54.271,-.086])
  end.glass(.121,end.w,low,h,0x424c4c,6,14,1,.479)
  for(const x of [.252,4.166,15.798]){
    end.lip(x-.191,x+.234,low,h+.153,1.86,0x6c6a64)
  }
  stack(f,end,4.467,15.447,low,h,14,0xa6a39c,1.479)
  for(const x of [27.411,39.909]){
    const line=side(f,[x,20.407],[x+11.852,20.407])
    stack(f,line,.103,line.w-.094,low,h,14,cream,.619)
    line.lip(0,.741,low,h,.917,0xa95e49)
  }
  deck(f,2.829,.317,15.583,19.997,h-.062,2.622,0x777a75,0x676867)
  deck(f,15.331,4.883,27.894,13.465,h-.061,2.632,0x646969,0x6e706d)
  service(f,17.62,10.186,h+2.445,6.381,5.123,1.079,ash)
  f.box(36.431,h-.046,10.298,34.882,.447,19.978,0x464748,0x686868)
}
function questEden(f){
  const r=side(f,[24.077,17.411],[24.022,.208])
  const inland=side(f,[.291,17.526],[24.131,17.403])
  for(const e of [r,inland]){
    stack(f,e,1.052,e.w-1.102,5.029,48.61,13,0x8d938f,.724)
    for(let j=0;j<4;j++){
      const x=.358+(e.w-.717)*j/3
      e.lip(x-.206,x+.206,4.914,48.909,.944,0x777972)
    }
  }
  deck(f,-.116,.017,24.176,17.619,48.461,.492,0x494b4b,0x777876)
  service(f,11.963,9.667,48.91,6.043,13.547,1.788,0x746f67)
}
function antipodean(f){
  // https://www.pba.nz/projects/antipodean
  const e=side(f,[31.266,65.217],[29.646,.721])
  const h=46.417,low=4.864
  for(const [a,b] of [[.771,12.678],[32.879,63.997]]){
    stack(f,e,a,b,low,h,13,pearl,.829)
  }
  for(let i=0;i<8;i++){
    const x=13.298+i*2.672
    e.lip(x-.118,x+.607,low,h+.348,1.049,0xb1a18a)
  }
  deck(f,13.109,10.227,31.014,48.82,h-.098,.766,0x4d514f,0x6a6c69)
  service(f,18.617,33.672,h+.609,8.9,14.118,1.851,ash)
}
export const foreshore={landings,courtyard,eighty,connect,jade,parkside,statesman,questEden,antipodean}
