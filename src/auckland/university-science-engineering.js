// The Engineering precinct occupies a single legacy LINZ parcel. Recover
// its individual envelopes from OSM building parts and the stepped laser
// profile. All thresholds match the ground and overpass systems here.
// https://www.auckland.ac.nz/en/engineering/about-the-faculty/our-faculty/location-and-campuses.html
// https://www.interstices.ac.nz/index.php/Interstices/issue/download/34/8 pp.124–127
import {graftonBed,graftonGardens} from './university-science-gardens.js'
import {engineering405} from './university-science-405.js'
import {theatre,theatreBlocked,theatreFloor} from './university-science-foyer.js'
import {elevation,walls,rectangle,roof,duct,entrance,steel,slate,black,ivory,silver,glass} from './university-science-parts.js'

const shadow=0x282f32,concrete=0xada89e,shell=0xaea998,brass=0x78654d
const x0=36.52,x1=62.129,back=-195.45,entry=43.36

// The older Conference Centre has a cluster of low, tapered standing
// seam roofs with clerestories rather than a single block. Ring order
// follows the octagonal eaves viewed from above.
const octagon=(x,z,w,d,r)=>[[x-w+r,z+d],[x+w-r,z+d],[x+w,z+d-r],[x+w,z-d+r],
  [x+w-r,z-d],[x-w+r,z-d],[x-w,z-d+r],[x-w,z+d-r]]
const conference=[
  [80.54,-37.83,22.38,18.65,6.698,43.59,47.87,.72],
  [80.307,-34.503,14.164,13.975,4.697,47.61,49.67,.647],
  [80.307,-34.503,10.032,9.638,3.038,50.43,54.129,.252],
  [75.596,-13.705,8.69,11.034,3.193,46.337,48.983,.212],
  [69.227,-54.122,9.196,8.481,3.744,47.829,50.927,.684],
  [52.179,-49.27,8.475,8.454,3.163,49.317,52.488,.291]
]

function pod(f,args,index){
  const [x,z,w,d,chamfer,y,t,k]=args
  const ring=s=>octagon(x,z,w*s,d*s,chamfer*s)
  const points=(s,h)=>ring(s).map(([u,v])=>[u,h,v])
  const length=index===0?1.96:index===1?1.13:.814
  const visible=ring(1-length/d)
  const base=index===2?49.421:index===1?46.042:30.06
  const floor=Math.max(base,y-4.004)
  const wallsHere=walls(f,visible)
  for(const e of wallsHere){
    const h=y-.181
    if(floor>base+.16){
      e.panel(0,e.w,base,floor,0,0x80705d,22)
      if(!f.far&&index===0){
        e.pane(.227,e.w-.227,floor-2.533,floor-.606,.023,0x3e4c4a,Math.max(1,Math.round(e.w/1.861)),1,1,67)
      }
    }
    if(index===2||index===4||index===5)e.panel(0,e.w,floor,h,0,brass,22)
    else e.pane(0,e.w,floor,h,0,0x384848,Math.ceil(e.w/1.252),1,1,28)
    e.panel(0,e.w,floor,floor+.522,.082,0x6a5b49)
    if(!f.coarse&&index!==2){
      e.posts(0,e.w,floor,h,Math.max(1,Math.round(e.w/3.025)),.19,.196,0x64513e,.273)
      e.panel(0,e.w,h-.712,h-.626,.103,brass)
    }
  }
  const low=points(1,y),high=points(k,t)
  f.shell(points(1,y-.232),low,0x645a4b)
  f.shell(low,high,0xbcb5a8,0xaaa49c,27)
  roof(f,ring(1),y-.232,0x625648,true)
  if(!f.far)for(let j=0;j<8;j++)f.line(low[j],high[j],.144,0xb4aa9b)
}
function conferenceCentre(f){
  conference.forEach((plan,i)=>pod(f,plan,i))
  f.shell(octagon(52.179,-49.27,2.404,2.387,.81).map(([x,v])=>[x,52.34,v]),
    octagon(52.179,-49.27,1.737,1.724,.611).map(([x,v])=>[x,55.653,v]),0xa69c8e,silver,27)
  f.box(75.234,48.88,-10.166,4.269,1.269,2.149,0x978e7f,shell)
  f.box(80.307,54.073,-34.503,4.031,.774,3.924,brass,concrete)
  const entranceSide=elevation(f,[66.319,-24.69],[66.319,-15.573])
  entranceSide.panel(0,entranceSide.w,38.861,45.421,0,brass)
  entrance(f,entranceSide,1.267,5.029,42.337,45.992,'Conference Centre   423')
}

// 401. The projecting, squared concrete shelves throw very long
// shadows across the window ribbons, including the corner glazing.
function tower(f){
  const plan=rectangle(39.032,-123.006,59.546,-102.553)
  const base=46.977,pitch=3.386
  const edges=walls(f,plan)
  for(const side of edges){
    side.pane(0,side.w,base,base+7*pitch,0,0x364441,11,7,1,88)
    if(!f.coarse){
      side.posts(.024,side.w-.024,base,70.685,11,.121,.08,shadow,.254)
      for(let i=1;i<6;i++){
        const p=side.w*i/6
        side.panel(p-.144,p+.144,base,70.737,.137,0x373631)
      }
    }
  }
  for(let i=0;i<=7;i++){
    const y=base+i*pitch
    f.box(49.289,y-.386,-112.779,21.64,.557,21.493,0x8c8476,0x928b7e,true)
    if(f.far||i===7)continue
    for(const side of edges){
      side.panel(-.51,side.w+.51,y+.126,y+.256,.562,0xc1bcb3)
      side.panel(0,side.w,y+.699,y+.808,.134,shadow)
      side.panel(0,side.w,y+2.463,y+2.528,.151,shadow)
      if(!f.coarse)side.panel(-.51,side.w+.51,y-.421,y-.313,.557,0x554e43)
    }
  }
  f.box(49.253,70.787,-112.767,20.649,.376,20.722,concrete,shell)
  f.box(49.082,71.104,-112.683,7.619,4.715,7.509,0xd5d0c6,ivory)
  f.box(49.085,75.744,-112.692,7.836,.226,7.728,steel,concrete)
  if(!f.far)for(let i=0;i<4;i++)f.box(49.072,72.213+i*.435,-116.454,5.193,.192,.095,slate)
}

function symonds(f){
  const ring=rectangle(x0,back,x1,-78.061)
  const [s,e,n,w]=walls(f,ring)
  const edge=47.272
  roof(f,ring,edge,0x99978d)
  n.panel(0,n.w,30.624,edge,0,0x383937,25)
  s.panel(0,s.w,29.964,edge,.019,concrete,22)
  e.panel(0,e.w,31.115,edge,.018,0x575653,22)
  e.pane(0,e.w,36.372,44.23,.041,0x3f4b53,53,2,1,26)
  n.pane(0,n.w,35.339,38.56,.044,0x34454b,13,1,24,182)
  n.pane(0,n.w,40.115,46.621,.042,0x454f54,12,2,1,58)
  w.panel(0,w.w,32.02,edge,-.146,0xb5b3aa,22)
  w.panel(0,w.w,edge-.288,edge,.078,slate)
  // 402. Leech Study Area, the two upper tiers and the dark projecting
  // window box on the west rim. Exterior grade rises towards Wellesley.
  const like=(v)=>v-back
  const start=like(-134.118),stop=like(-121.93)
  w.panel(0,start,39.083,edge,-.042,0x454a4c,25)
  for(const y of [39.594,43.54]){
    w.pane(.26,start-.183,y,y+2.881,.045,0x394d56,34,1,1,33)
    if(!f.coarse)w.posts(.252,start-.177,y,y+2.881,17,.184,.076,0x919293,.274)
  }
  w.pane(0,start,35.495,39.186,.022,0x3f5159,33,1,24,138)
  const study=elevation(f,[36.071,-165.246],[36.071,-153.218])
  study.panel(0,study.w,39.167,49.531,.025,0x424549,25)
  study.pane(.274,study.w-.278,40.453,48.941,.062,0x3b535f,8,2,1)
  if(!f.coarse)study.posts(.273,study.w-.274,40.453,48.942,8,.086,.065,steel)
  f.box(39.622,43.26,-159.226,6.962,6.274,12.15,0x47494a,concrete,true)
  f.box(50.331,34.924,-198.143,11.331,16.883,6.649,0x434953,concrete)
  f.box(50.369,47.229,-183.359,11.563,4.797,37.034,0x50575a,steel)
  if(!f.far){
    for(const z of [-191.434,-196.408])f.box(50.361,44.614,z,11.928,1.449,.628,slate)
    for(const d of [-164.932,-135.491])f.box(49.6,47.146,d,13.3,2.263,1.086,silver,concrete)
    for(const u of [43.918,55.069])f.box(u,47.151,-148.721,.936,2.36,29.502,steel,silver)
    duct(f,49.536,-156.618,47.179,4.606,10.221,1.918)
  }
  // Two public thresholds, one on the underpass walking level and one
  // on the bridge. No walls intrude into the open stairwell below.
  w.pane(start,like(-102.395),39.091,43.102,.016,glass,18,1,24,127)
  w.pane(start,like(-102.395),43.113,47.145,.019,0x426368,18,1,24,17)
  const door=elevation(f,[x0-.069,-129.515],[x0-.069,-124.213])
  entrance(f,door,0,door.w,entry,47.165,'Engineering   401')
  if(!f.coarse){
    w.posts(start,stop,43.273,47.13,7,.117,.073,black)
    w.sign(start+1.76,45.396,.192,2.722,.557,'Engineering')
    w.sign(like(-117.65),41.581,.159,3.62,.471,'Faculty of Engineering')
    w.sign(like(-109.681),42.334,.151,1.474,.585,'401')
    w.posts(like(-121.912),like(-103.246),39.23,46.876,13,.118,.063,black)
  }
  f.box(34.325,46.745,-116.262,4.608,.733,11.639,0x7f8582,0x939794,true)
  for(const v of [-120.392,-116.554,-112.412])f.light(34.165,46.709,v,1.62,.104,39.17)
  w.pane(like(-102.395),w.w,40.108,edge-.278,.022,0x3e6064,14,2,0,154)
  if(!f.coarse)w.posts(like(-102.395),w.w,40.153,47.101,14,.138,.078,0x303b3c,.157)
  f.box(49.16,47.205,-89.518,18.815,3.403,16.523,concrete,shell)
  const sh=elevation(f,[39.679,-97.932],[39.679,-81.127])
  sh.pane(.148,sh.w-.14,47.235,50.076,.05,0x3b4a4c,11,1,1,46)
  tower(f)
}

function grafton(f){
  const slab=rectangle(62.063,-171.388,76.321,-79.484)
  const [s,e,n]=walls(f,slab)
  s.pane(0,s.w,37.157,47.573,.041,0x466074,8,3,0,24)
  s.panel(0,s.w,33.86,37.159,0,slate)
  e.panel(0,e.w,28.138,47.936,-.11,concrete,22)
  e.pane(0,e.w,36.912,47.587,.041,0x344254,49,3,1,83)
  roof(f,slab,47.934,steel)
  n.panel(0,n.w,27.814,35.515,-.048,ivory,22)
  n.pane(0,n.w,35.468,39.146,-.132,0x53737d,9,1,24,96)
  n.pane(0,n.w,39.146,47.649,.028,0x365460,9,2,0,71)
  n.panel(0,n.w,47.647,47.946,.092,black)
  n.panel(0,n.w,38.954,39.456,.119,shadow)
  entrance(f,n,.645,5.411,35.49,38.95,'Engineering  405')
  if(!f.coarse){
    n.posts(0,n.w,39.159,47.736,9,.102,.092,shadow,.241)
    for(let j=1;j<9;j++){
      const p=n.w*j/9
      const A=n.at(p,39.164,.061),B=n.at(p,47.784,.061),C=n.at(p,47.784,1.04),D=n.at(p,39.164,1.04)
      f.face(0x648a9b,A,B,C,D)
      f.face(0x58788a,D,C,B,A)
    }
    n.sign(8.82,37.777,.135,4.447,.603,'Faculty of Engineering')
    for(let i=0;i<4;i++)f.light(63.806+3.514*i,39.1,-172.387,.192,.348,35.49)
  }
  f.box(69.192,39.133,-171.916,14.405,.386,1.861,shadow,silver,true)
  f.box(69.196,47.79,-171.94,14.49,.242,1.85,shadow,steel,true)
  e.pane(3.157,10.916,35.604,39.161,.053,glass,5,1,0)
  f.box(68.745,47.873,-106.753,13.519,4.56,51.727,steel,0x71919a)
  if(!f.far)for(let v=-130.29;v< -82;v+=4.093){
    f.box(68.69,52.36,v,13.813,.281,.169,steel)
  }
}
export function engineering(f){
  engineering405(f)
  grafton(f)
  graftonGardens(f)
  symonds(f)
  theatre(f)
  conferenceCentre(f)
}

export function engineeringBlocked(u,v,r){
  if(u<29.831-r||u>104.026+r||v< -201.525-r||v> -2.29+r)return false
  const inside=(l,a,h,b)=>u>=l-r&&u<=h+r&&v>=a-r&&v<=b+r
  if(graftonBed(u,v,r)||inside(x0,back,x1,-78.055)||inside(44.535,-201.471,56.098,back)||
      inside(x1,-171.388,76.321,-79.484)||inside(76.19,-158.47,104.026,-66.886)||
      inside(83.73,-164.186,94.284,-158.32)||inside(83.733,-66.997,94.277,-64.189)||
      inside(54.368,-79.5,57.168,-56.52)||theatreBlocked(u,v,r))return true
  if(v< -62.642-r)return false
  for(const [i,[x,z,w,d,c]] of conference.entries()){
    const offset=i===0?1.96:i===1?1.13:.814
    const s=1-offset/d
    const a=Math.abs(u-x),b=Math.abs(v-z)
    if(a<w*s+r&&b<d*s+r&&a+b<(w+d-c)*s+r*1.415)return true
  }
  return inside(66.221,-24.8,68.36,-15.59)
}
export {theatreFloor}
