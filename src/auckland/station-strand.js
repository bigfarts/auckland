import {stationStrip} from './night-lamps-strips.js'
import {stationInterior} from './station-chambers.js'
import {stations} from './station-index.js'
import {owns,ribbon} from './station-eastern-kit.js'
import {strandLobby as Y} from './station-strand-access.js'
import {stationLetters,beacon} from './station-entrance-details.js'
import {sign} from './station-furniture.js'

const [s]=stations.get('The Strand')
const at=(b,u,v)=>owns(b,s,u,v)
const stone=0x918982,brick=0x894639,iron=0x432d2c,tile=0x823e35,pale=0xdeddd2
const dark=0x1c2431,silver=0xb9bbbd,white=0xe6e6df,glass=0x304148,charcoal=0x22272b
const half=Math.PI*.5

// Foyer and cafe in the old railway signals building. Two hipped wings
// are separated by a narrow glazed lobby opposite the platform walk.
function hipped(b,u,v,w,d,y,rise){
  b.at(u,y,v,w>d?0:half,()=>{
    const x=Math.max(w,d)*.5+.217,z=Math.min(w,d)*.5+.212
    const l=Math.max(.113,x-z*.941),e=x+.061
    for(const k of [-1,1])b.at(0,0,0,k===1?0:Math.PI,()=>{
      b.face('roof',tile,[-x,0,z],[x,0,z],[l,rise,0],[-l,rise,0])
      b.face('roof',0x77382d,[x,0,z],[x,0,-z],[l,rise,0])
      b.box(0,-.127,z,2*e,.223,.162,iron,'metal')
      b.box(x,-.101,0,.113,.244,z*2,iron,'metal')
      for(const side of [-1,1]){
        b.line(side*x,.063,z,side*l,rise+.063,0,.135,.172,0x994b39,'roof')
      }
      if(!b.level)for(let i=1;i<10;i++){
        const t=i/10,v=z*(1-t),u=x-(x-l)*t
        b.box(0,rise*t+.007,v,2*u,.027,.041,0x733128)
      }
    })
    b.pipe([-l,rise,0],[l,rise,0],.123,0x9d5741,'roof',.123,b.level?5:8)
    b.box(0,-.262,0,x*2,.224,z*2,0xb9a58a)
  })
}

function sash(b,x,y,w,d,crossed=false){
  b.box(x,y,0,w+.104,d+.127,.122,0x59382d,'metal')
  b.box(x,y,.067,w,d,.054,glass,'metal')
  b.box(x,y-d*.5-.083,.073,w+.275,.116,.259,0x955640,'brick')
  if(b.level===2)return
  const n=crossed?3:2
  for(let j=0;j<=n;j++){
    const u=x+w*(j/n-.5)
    b.box(u,y,.104,.057,d+.073,.083,white,'metal')
    if(j===n||b.level||!crossed)continue
    b.beam(u,y+d*.497,u+w/n,y+d*.176,.129,.036,.032,white,'metal')
    b.beam(u,y+d*.176,u+w/n,y+d*.497,.129,.036,.032,white,'metal')
  }
  for(const t of [-.5,.17,.499])b.box(x,y+d*t,.115,w,.054,.073,pale,'metal')
  if(!b.level)b.box(x,y+d*.291,.102,w,.021,.043,0xa4917f,'metal')
}
function signalRoom(b){
  const l=134.403,r=149.457,a=15.449,c=20.964
  const u=(l+r)*.5,v=(a+c)*.5
  if(!at(b,u,v))return
  b.box(u,7.177,v,r-l,6.786,c-a,brick,'brick',.602)
  hipped(b,u,v,r-l,c-a,10.792,1.519)
  for(let d of [-1,1]){
    b.at(d<0?l:r,0,v,d*half,()=>{
      for(const x of [-1.449,0,1.449])sash(b,x,9.125,.968,1.602)
      b.box(0,8.024,.058,c-a+.221,.149,.213,0x66362d,'brick')
      if(d<0){
        for(let x of [-1.119,1.141])sash(b,x,6.494,1.751,1.536)
      }
    })
    b.at(u,0,d<0?a:c,d<0?Math.PI:0,()=>{
      for(let i=-4;i<=4;i++)sash(b,1.5*i,9.123,1.227,1.673)
      for(const x of [-6.787,-.41,6.687])b.box(x,6.577,.088,.312,3.411,.338,0x864635,'brick')
      b.box(0,8.037,.039,r-l,.123,.243,iron,'metal')
    })
  }
  b.box(l-.096,9.128,v, .104,2.186,5.089,0x9fb7c8,'screenGlass')
}
function frontage(b){
  if(!at(b,139.77,30.354))return
  const x=135.943,H=9.586
  b.at(x,0,31.892,-half,()=>{
    b.box(0,6.934,0,16.72,5.163,.591,brick,'brick',.72)
    for(const u of [-8.112,-3.669,2.26,8.052])b.box(u,6.944,.269,.463,5.409,.293,brick,'brick',.791)
    for(let i of [-1,1]){
      b.box(8.031*i,6.983,.498,.111,5.657,.105,0x572c23,'metal')
    }
    b.at(0,0,.319,0,()=>{
      for(const u of [-6.899,-5.521,-4.304])sash(b,u,6.989,1.054,2.191,true)
      for(const u of [-2.312,-.846,.611,3.76,5.25,6.738])sash(b,u,6.942,1.255,2.866,true)
    })
    b.box(-5.872,8.943,.311,4.169,.753,.119,charcoal,'metal')
    sign(b,'name','THE STRAND',0,-5.872,8.936,.385,3.87,.606)
    b.box(.682,H+.154,.126,5.736,.743,.32,0x542d24,'brick')
    if(!b.level)stationLetters(b,'THE STRAND',.666,H+.17,.319,0,4.518,.467)
  })
  b.box(140.478,6.885,40.142,9.151,5.04,.493,brick,'brick')
  b.box(145.074,6.891,38.014,.479,5.021,4.234,brick,'brick')
  b.box(138.445,6.902,23.813,4.921,5.039,.477,brick,'brick')
  b.box(137.952,6.893,25.914,3.945,5.03,4.137,0xb4a289,'pierFace')
  b.box(140.53,6.884,37.648,8.941,5.018,4.544,0xa6835d,'pierFace')
  b.box(145.01,6.841,25.991,.625,5.149,4.829,brick,'brick')
  hipped(b,140.411,31.889,9.287,16.998,9.634,2.616)
  // Main glazed return between the two wings.
  b.box(140.601,8.857,22.336,10.014,.379,3.148,iron,'metal')
  b.box(135.874,8.317,22.273,.179,.739,2.759,0x607076,'screenGlass')
  b.box(135.801,7.956,22.296,.143,.126,2.638,iron,'metal')
  for(let k of [-1,1]){
    b.box(135.812,6.859,22.331+k*1.257,.174,3.522,.13,iron,'metal')
    b.box(135.809,6.447,22.331+k*1.072,.097,2.595,.361,0x7c949c,'screenGlass')
    b.box(135.747,6.111,22.331+k*1.099,.062,.518,.041,white,'metal')
  }
  b.box(144.941,6.739,22.325,.513,4.11,2.999,brick,'brick')
  if(!b.level){
    for(let u=136.948;u<145;u+=2.143)stationStrip(b,u,8.561,22.339,.663,.049,.094,0xfff7d6,Y,true)
    b.at(132.286,4.845,29.526,-half,()=>beacon(b,0,0,0,0))
  }
}

function lounge(b){
  if(!at(b,140.65,30.762))return
  b.box(140.622,9.16,31.771,8.953,.205,16.352,0xe8dfcc)
  b.box(140.512,5.019,31.563,8.934,.232,15.732,0xb2a48b,'pierFace')
  ribbon(b,s,[145.092,28.377,Y,8.974],[145.09,35.135,Y,8.974],5,{glass:0x95b1b3,post:0xa8abab})
  b.box(145.107,8.535,31.729,.168,.913,6.858,0xd4d4cf,'metal')
  b.box(145.102,7.961,31.727,.071,.131,6.86,iron,'metal')
  b.box(144.835,5.621,31.738,.177,.976,6.835,0x949794,'metal')
  // The counter faces the east-facing windows overlooking the timber
  // deck. Keep the end of the counter open on the entrance side.
  b.box(138.15,Y+.493,30.311,.92,.968,3.377,0x75816e,'brick')
  b.box(138.163,Y+.983,30.294,1.116,.117,3.463,white,'pierFace')
  b.box(139.346,Y+.451,28.563,2.471,.916,.864,0x827b6c,'brick')
  b.box(139.346,Y+.934,28.541,2.581,.113,.957,white,'pierFace')
  b.box(139.57,Y+1.199,28.541,.532,.491,.561,charcoal,'metal')
  b.box(139.56,Y+1.286,28.863,.446,.198,.037,0x7197a0,'stationLight')
  b.box(138.547,Y+1.291,30.669,.49,.538,.596,iron,'metal')
  b.box(138.834,Y+1.243,30.668,.09,.378,.528,silver,'metal')
  b.box(143.755,Y+.44,35.111,2.163,.925,.266,0xe9ddd4,'paint')
  if(b.level===2)return
  for(let i=0;i<3;i++){
    const u=137.271+i*2.498
    for(const v of [29.67,33.814]){
      b.pipe([u,9.027,v],[u,9.047,v],.133,0xfff0d9,'stationLight',.127,10)
    }
  }
  b.at(139.772,Y,27.887,Math.PI,()=>sign(b,'name','Check in',0,0,2.1,.053,1.625,.316))
  b.at(136.384,6.435,34.551,-half,()=>{
    b.box(0,-.199,0,1.263,1.651,.131,iron,'metal')
    sign(b,'route',s.title,1,0,-.215,.081,1.107,1.529)
  })
  b.box(140.462,Y+3.044,33.85,8.133,.293,.226,0x43382d,'metal')
  for(const u of [136.994,143.808]){
    b.box(u,Y+1.789,33.853,.206,2.881,.215,0x534636,'metal')
    b.box(u,Y+3.036,33.86,.356,.332,.324,0x27272a,'metal')
  }
  if(!b.level){
    for(let i=0;i<5;i++){
      const y=Y+1.037
      b.pipe([138.398,y,29.162+i*.193],[138.398,y+.107,29.162+i*.193],.041,pale,'paint',.063,8)
    }
    for(const u of [137.896,138.534])for(const v of [29.331,31.826]){
      b.box(u,Y+2.968,v,.034,1.797,.035,iron,'metal')
    }
    b.box(138.213,Y+2.105,30.588,.744,.087,2.616,0x513521,'paint')
    for(let i=0;i<9;i++){
      const v=29.419+.281*i
      b.pipe([138.217,Y+2.143,v],[138.217,Y+2.326,v],.083,stone,'pierFace',.137,8)
      for(const d of [-1,1])b.line(138.217,Y+2.291,v,138.217+.128*d,Y+2.505+.04*Math.sin(i),v+.056,.117,.112,0x42623c)
    }
  }
}
function walkway(b){
  // The glass awning and its steel uprights follow the approach down
  // from the passenger platforms to the brick signal building.
  for(let i=0;i<7;i++){
    const u=110.101+i*2.948,y=5.423-.0183*(u-110)
    if(!at(b,u,18.741))continue
    b.box(u+1.474,y+2.727,18.457,2.998,.103,2.819,0x909b99,'metal')
    b.box(u+1.474,y+2.649,18.457,2.957,.031,2.701,0xfff0d6,'paint')
    for(const v of [17.109,19.867]){
      b.box(u,y+1.055,v,.087,3.289,.095,dark,'metal')
      b.box(u+1.473,y+2.648,v,2.962,.176,.096,charcoal,'metal')
    }
    if(b.level<2){
      stationStrip(b,u+1.472,y+2.623,18.476,1.11,.028,.132,0xfff9d8,y)
      if(i<6)b.face('screenGlass',0x9eafaf,[u,y,17.096],[u+2.957,y-.047,17.096],
        [u+2.957,y+2.551,17.096],[u,y+2.596,17.096])
    }
  }
}

function shelter(b){
  if(!at(b,-64.178,17.215))return
  const y=6.674
  // The survey polygon over the platform is a roof over the walking lane.
  // Keep the baggage store on the kerb side of the pedestrian lane.
  b.box(-66.153,7.446,20.714,16.987,3.42,4.717,0x969992,'pierFace')
  b.box(-63.671,9.751,16.193,17.32,.247,5.396,0xc9ccc4,'metal')
  b.box(-63.671,9.589,16.198,17.34,.087,5.372,0xe0dfd6,'paint')
  b.box(-66.263,9.154,20.847,17.077,.275,4.935,0xc5c3bb,'metal')
  b.box(-63.671,9.565,13.427,17.562,.279,.181,0x929a9d,'metal')
  for(let i=0;i<6;i++){
    const x=-72.182+i*2.849
    b.box(x,y+1.483,17.74,.102,3.11,.104,0xd5cfbe,'metal')
    b.box(x+1.426,y+1.298,17.834,2.807,2.529,.047,0x66787d,'screenGlass')
    if(i%2===0)b.box(x+1.424,y+1.251,18.297,2.783,2.462,.054,0x2f454e,'metal')
    if(b.level===2)continue
    b.box(x+1.421,y+.492,17.392,2.378,.111,.467,0xb79e77,'paint')
    for(const d of [-1,1]){
      b.box(x+1.421+d*.762,y+.204,17.398,.088,.559,.323,iron,'metal')
      b.pipe([x+1.423+d*.585,9.496,14.845],[x+1.423+d*.585,9.539,14.845],
        .116,0xffebc4,'stationLight',.104,10)
    }
    b.box(x+1.414,y+1.232,17.665,2.81,.036,.052,pale,'metal')
  }
  b.at(-64.695,8.864,17.61,Math.PI,()=>{
    b.box(0,0,0,2.641,.391,.086,0x173154)
    sign(b,'name',s.title,1,0,0,.047,2.603,.366)
  })
  b.at(-63.55,8.616,23.16,0,()=>{
    b.box(0,0,0,4.008,.64,.131,charcoal)
    sign(b,'name','Baggage',1,0,0,.081,3.979,.593)
  })
}

export function strand(b){
  if(Math.hypot(b.cx-s.x,b.cz-s.z)>164+b.size*.711)return
  b.at(s.x,0,s.z,s.yaw,()=>{
    shelter(b)
    signalRoom(b)
    frontage(b)
    lounge(stationInterior(b))
    walkway(b)
  })
}
