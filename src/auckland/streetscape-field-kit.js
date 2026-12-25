// Confirmed upright pairs and light banks. Auckland 2024 survey and
// 2024–25 imagery, see scripts/auckland/field-frames.md for controls.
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

// Light shaft foot, centre of lamp bank, top, spacing, source angle.
// The third pole at Ostend Domain belongs to the existing club model.
export const fieldLights=[
  [26125.98,-6127.33,26125.72,-6126.85,19.11,1.05,-.847],
  [26111.4,-6039.28,26111.74,-6039.69,19.1,1.13,2.319]
]

const route=r=>!(r.flags&6)&&(r.k<=14||r.k===16||r.k===17||r.k===21)
const clear=(b,x,z)=>!b.region.blocked(x,z,.26)&&!b.region.roadAt(x,z,.26,route)
const white=0xdadcd6,ink=0x323536,steel=0x484f53

function frame(b,[x,z,y,lower],X,Z,height,sleeve){
  const angle=Math.atan2(X-x,Z-z),c=Math.cos(angle),s=Math.sin(angle)
  const post=lower?3.68:2.8
  const level=u=>groundAt(b,x+c*u,z-s*u)
  const floor=level(0),limits=[level(-post),level(post)]
  if(Math.abs(y-floor-3)>.32||limits.some(h=>Math.abs(h-floor)>.25))return
  for(const a of [-post,0,post])if(!clear(b,x+c*a,z-s*a))return
  const coarse=b.level===2,id=coarse?'far':'paint'
  const count=coarse?5:b.level?7:11
  b.at(x,.132,z,angle,()=>{
    const rail=(extent,h)=>b.pipe([-extent,h,0],[extent,h,0],.057,white,id,.057,count)
    // The combined frame has a wide lower goal. The tall pair begins
    // on its crossbar, leaving the entire opening beneath it free.
    if(lower)rail(post,lower)
    rail(2.8,y)
    if(sleeve)b.pipe([-sleeve/2,y,0],[sleeve/2,y,0],.063,ink,id,.063,count,false)
    for(const [j,sign] of [-1,1].entries()){
      const start=limits[j]-.24,u=2.8*sign,a=post*sign
      if(lower)b.pipe([a,start,0],[a,lower+.01,0],.066,white,id,.063,count)
      b.pipe([u,lower??start,0],[u,floor+height,0],.064,white,id,.042,count)
      b.hit(a,0,.146,.146)
    }
  })
}

function bank(b,[x,z,X,Z,h,d,yaw]){
  const y=groundAt(b,x,z)
  if(!clear(b,x,z)||Math.abs(h-y-17)>.72)return
  // Align the three heads with the measured long axis of the bank.
  // Its short bracket can be oblique to that axis.
  const id=b.level===2?'far':'metal'
  b.pipe([x,y-.22,z],[x,h-.16,z],.12,steel,id,.067,b.level?6:10)
  b.box(x,y+.12,z,.398,.308,.398,0x898982,id)
  b.hit(x,z,.398,.398)
  b.line(x,h-.233,z,X,h-.233,Z,.089,.081,steel,id)
  b.at(X,0,Z,yaw,()=>{
    b.box(0,h-.223,0,2*d+.32,.076,.118,steel,id)
    for(const u of [-d,0,d]){
      b.at(u,h-.127,0,0,()=>{
        b.box(0,0,0,.721,.14,.69,steel,id)
        if(b.level<2)b.box(0,-.082,0,.635,.039,.618,0xbbbeb9,'paint')
      },-.375)
    }
  })
}

export function fieldEquipment(b){
  for(const [,a,c,top,sleeve] of fieldFrames){
    if(b.covers(a[0],a[1]))frame(b,a,c[0],c[1],top,sleeve)
    if(b.covers(c[0],c[1]))frame(b,c,a[0],a[1],top,sleeve)
  }
  for(const r of fieldLights)if(b.covers(r[0],r[1]))bank(b,r)
}
