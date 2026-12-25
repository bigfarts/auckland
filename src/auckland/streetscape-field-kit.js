// Confirmed upright pairs and light banks. Auckland 2024 survey and
// 2024–25 imagery, see scripts/auckland/field-frames.md for controls.
import {turfMasts} from './streetscape-turf-lights.js'
import {hockeyMasts,serviceMast} from './streetscape-hockey-masts.js'
import {sportBank} from './night-lamps-sport.js'
import {groundAt} from './streetscape-height.js'

// OSM way, ends [east,south,bar elevation,optional lower bar], tip
// height above the local turf and optional dark centre sleeve width.
export const fieldFrames=[
  [428368530,[-24103.54,-64529,27.58,27.11],[-24004.73,-64545.67,27.72,27.26],7.7],
  [972978118,[-866.73,-1120.09,40.75],[-859.06,-1032.72,38.44],6.1],
  [56060377,[-1068.8,2683.45,36.1],[-1041.16,2587.03,35.82],10.7],
  [729862910,[26147.53,-6051.17,4.95],[26088.94,-6116.51,5.15],11.9,.44],
  [53544119,[3754.25,12290.08,11.02],[3680.74,12358.13,12.10],5.85],
  [53544116,[3665.15,12372.61,12.30],[3591.44,12440.53,13.21],7.95],
  [883623733,[7145.42,13286.93,22.57],[7092.02,13346.52,22.15],5.85]
]

// Freestanding lower goals. Final column is post-to-post width.
// See field-soccer.md for the retained and rejected pairs.
export const fieldSoccer=[
  [714628367,[-7549.68,-7134.59,19.97],[-7568.66,-7191.49,19.98],7.42],
  [972978119,[-894.78,-1051.20,37.99],[-827.24,-1057.63,38.67],4.90],
  [634128314,[14874.8,12790.18,35.51],[14850.34,12891.76,36.62],7.42],
  [1195158175,[14674.69,12857,34.60],[14701.35,12760.43,33.60],7.42],
  [1179614609,[7151.78,13734.86,23.68],[7093.46,13806.35,23.99],7.42]
]

// Light shaft foot, centre of lamp bank, top, spacing, source angle.
// The third pole at Ostend Domain belongs to the existing club model.
export const fieldLights=[
  [26125.98,-6127.33,26125.72,-6126.85,19.11,1.05,-.847],
  [26111.4,-6039.28,26111.74,-6039.69,19.1,1.13,2.319]
]

// Head separation, yaw, count and housing family follow the two
// positions and elevation. The last value checks the local grade.
export const trainingLights=[
  [-915.22,-18582.13,-915.14,-18582.28,44.18,0.998,1.648,5,0,23.6],
  [-920.65,-18661.21,-920.35,-18660.97,44.17,0.998,1.634,5,0,23.6],
  [-894.15,-18692.21,-894.22,-18692.22,40.76,1.01,-3.088,6,0,23.8],
  [-845.63,-18695.39,-845.67,-18695.31,41.21,1.01,-3.082,6,0,24.3],
  [-898.71,-18760.1,-898.64,-18759.67,39.79,0.968,0.097,4,0,23.0],
  [-2732.75,323.42,-2732.79,323.56,25.2,1.155,-0.817,4,1,6.3],
  [-2820.99,354.61,-2820.85,354.67,25.16,1.155,2.361,4,1,6.7],
  [-2760.81,295.09,-2760.81,295.11,25.24,1.155,-0.773,4,1,6.4],
  [-2848.95,326.11,-2848.95,326.15,25.33,1.155,2.344,4,1,6.7],
  [-797.74,498.8,-797.92,498.84,39.98,1.11,-0.842,2,1,23.0],
  [-865.75,545.83,-865.6,545.66,40.18,1.06,2.198,2,1,23.2],
  [-8651.86,2192.77,-8651.82,2192.64,36.14,1.634,-3.114,2,0,19.5],
  [-8709.85,2117.04,-8709.56,2117.37,36.91,1.634,0.019,2,0,20.4],
  [-1011.93,2625.66,-1012.09,2625.74,48.44,0.953,-1.821,4,1,32.6],
  [-3717.21,4371.01,-3717.17,4370.91,58.98,0.91,-0.735,2,0,41.9],
  [-3741.34,4349.07,-3741.63,4349.24,59.12,0.91,-0.828,2,0,42.1],
  [-10893.42,5270.88,-10893.1,5271.03,51.23,2.15,1.366,2,1,33.1],
  [-10818.89,5128.8,-10818.83,5128.88,51.51,1.89,-2.165,2,1,31.3],
  [-10791.17,5087.6,-10791.18,5087.54,51.49,0.998,-2.113,3,1,31.3],
  [-10888.93,5081.89,-10888.87,5082.01,51.4,1.87,1.009,2,1,31.3],
  [-10861.18,5040.63,-10861.13,5040.59,51.54,0.998,1.08,3,1,31.3],
  [-10833.62,4999.09,-10833.66,4999.26,51.36,2.42,0.986,2,1,31.3],
  [3633.16,12351.07,3632.98,12351.37,24.57,1.17,1.075,1,2,9.6],
  [3571.78,12408.03,3571.64,12408.05,25.5,1.17,0.395,1,2,10.4],
  [3592.37,12388.78,3592.34,12388.93,25.27,1.17,0.231,1,2,10.2],
  [3612.74,12370.11,3612.8,12370.26,24.87,1.17,1.154,1,2,9.9],
  [14857.44,12771.75,14857.3,12772.0,46.75,0.769,-0.116,2,0,30.8]
]

const route=r=>!(r.flags&6)&&(r.k<=14||r.k===16||r.k===17||r.k===21)
const clear=(b,x,z)=>!b.region.blocked(x,z,.26)&&!b.region.roadAt(x,z,.26,route)
const white=0xdadcd6,ink=0x323536,steel=0x484f53

function frame(b,[x,z,y,lower],X,Z,height,sleeve,half=2.8){
  const angle=Math.atan2(X-x,Z-z),c=Math.cos(angle),s=Math.sin(angle)
  const post=lower?3.68:half
  const level=u=>groundAt(b,x+c*u,z-s*u)
  const floor=level(0),limits=[level(-post),level(post)]
  if(Math.abs(y-floor-(height?3:2.42))>.32||limits.some(h=>Math.abs(h-floor)>.25))return
  for(const a of [-post,0,post])if(!clear(b,x+c*a,z-s*a))return
  const coarse=b.level===2,id=coarse?'far':'paint'
  const count=coarse?5:b.level?7:11
  b.at(x,.132,z,angle,()=>{
    const rail=(extent,h)=>b.pipe([-extent,h,0],[extent,h,0],.057,white,id,.057,count)
    // The combined frame has a wide lower goal. The tall pair begins
    // on its crossbar, leaving the entire opening beneath it free.
    if(lower)rail(post,lower)
    rail(half,y)
    if(sleeve)b.pipe([-sleeve/2,y,0],[sleeve/2,y,0],.063,ink,id,.063,count,false)
    for(const [j,sign] of [-1,1].entries()){
      const start=limits[j]-.24,u=half*sign,a=post*sign
      if(lower)b.pipe([a,start,0],[a,lower+.01,0],.066,white,id,.063,count)
      if(height)b.pipe([u,lower??start,0],[u,floor+height,0],.064,white,id,.042,count)
      else b.pipe([u,start,0],[u,y+.052,0],.059,white,id,.059,count)
      b.hit(a,0,.146,.146)
    }
  })
}

export function fieldBank(b,[x,z,X,Z,h,d,yaw,count=3,finish=1,grade]){
  const y=groundAt(b,x,z)
  if(!clear(b,x,z)||Math.abs(y-(grade??(h-17)))>.72)return
  // Align the three heads with the measured long axis of the bank.
  // Its short bracket can be oblique to that axis.
  const id=b.level===2?'far':'metal'
  const pole=finish===0?0x959a99:finish===2?0xb6b5aa:steel
  b.pipe([x,y-.22,z],[x,h-.16,z],.12,pole,id,.067,b.level?6:10)
  b.box(x,y+.12,z,.398,.308,.398,0x898982,id)
  b.hit(x,z,.398,.398)
  b.line(x,h-.233,z,X,h-.233,Z,.089,.081,pole,id)
  const housing=finish===0?0xb4b6b2:0x434c50
  const heads=[]
  b.at(X,0,Z,yaw,()=>{
    function row(n,height){
      const span=(n-1)*d
      b.box(0,height-.223,0,span+.32,.076,.118,pole,id)
      for(let i=0;i<n;i++){
        const u=i*d-span*.5
        b.at(u,height-.127,0,0,()=>{
          heads.push(b.worldPoint(0,-.107,0))
          const w=finish===2?1.07:.721
          b.box(0,0,0,w,.14,.69,housing,id)
          if(b.level<2)b.box(0,-.082,0,w-.086,.039,.618,0xbbbeb9,'paint')
        },-.375)
      }
    }
    if(count===6){
      row(4,h)
      b.box(0,h-.637,0,.115,.851,.113,pole,id)
      row(2,h-.837)
    }else row(count,h)
  })
  sportBank(b,y,yaw,heads)
}

export function fieldEquipment(b){
  hockeyMasts(b)
  serviceMast(b)
  turfMasts(b)
  for(const [,a,c,top,sleeve] of fieldFrames){
    if(b.covers(a[0],a[1]))frame(b,a,c[0],c[1],top,sleeve)
    if(b.covers(c[0],c[1]))frame(b,c,a[0],a[1],top,sleeve)
  }
  for(const [,a,c,width] of fieldSoccer){
    if(b.covers(a[0],a[1]))frame(b,a,c[0],c[1],0,0,width*.5)
    if(b.covers(c[0],c[1]))frame(b,c,a[0],a[1],0,0,width*.5)
  }
  for(const r of fieldLights)if(b.covers(r[0],r[1]))fieldBank(b,r)
  for(const r of trainingLights)if(b.covers(r[0],r[1]))fieldBank(b,r)
}
