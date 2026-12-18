// Reconstruct the individual stripes on the surveyed park-and-ride
// hardstand. AT publishes the totals but not a polygon per stall. The
// 2022 design fixes their orientation and the west mobility bank. Fit
// the lengths to the as-built loop, six aisles and south crossing in
// OSM (December 2026). Never overlay later individually surveyed bays.
import {inLot,lotPoint,druryLot,druryParkingGrade} from './station-drury-grade.js'

const boundary=[8623,2443,7376,2068,7163,2392,7067,2744,7058,2776,7042,2846,
  8231,3160,8328,3164,8396,3139,8442,3085,8623,2443]
const loop=[17041,5439,16818,6172,16680,6278,16603,6311,16400,6259,16037,6146,
  15697,6050,15336,5948,14962,5852,14584,5719,14259,5632,14285,5534,14463,4860,
  14859,4283,15019,4289,15377,4395,15745,4488,16109,4599,16476,4715,16814,4807,
  17123,4876,17144,4946,17041,5439]
const runs=[
  [1546506153,14626,5581],[1546506152,15011,5681],[1546506151,15383,5778],
  [1546506148,15747,5873],[1546506149,16093,5964],[1546506150,16457,6059]
]
const points=(a,b)=>inLot(16800+a*.05,27600+b*.05)
const at=i=>points(loop[2*i],loop[2*i+1])
const current=new WeakMap()
function mapped(s){
  const p=s.a[34]?.[2]
  if(!p||p.length!==boundary.length||boundary.some((n,i)=>n!==p[i]))return false
  let found=0
  for(const [id,k,,,,,,q] of s.r){
    if(k!==21||id<1546506147||id>1546506153)continue
    if(id===1546506147){
      if(q.length!==loop.length||loop.some((n,i)=>n!==q[i]))return false
    }else{
      const i=runs.findIndex(r=>r[0]===id),run=runs[i]
      const n=(14+i)*2,d=(9-i)*2
      const a=id===1546506148?d:n,b=a===n?d:n
      if(q.length!==6||q[2]!==run[1]||q[3]!==run[2]||q[0]!==loop[a]||
        q[1]!==loop[a+1]||q[4]!==loop[b]||q[5]!==loop[b+1])return false
    }
    found++
  }
  if(found!==7)return false
  for(const [k,,a] of s.a){
    if(k!==7||a.length!==10)continue
    const [u,v]=points(2*a[0],2*a[1])
    if(u>0&&u<142&&v>11&&v<73)return false
  }
  return true
}
export function druryLotAt(b,pad=0){
  const r=b.size*.5+pad
  if(b.cx+r<17502||b.cz+r<27805||b.cx-r>17664||b.cz-r>27918||!b.region?.near)return
  for(const s of b.region.near(b.cx,b.cz,r)){
    if(s.i!==14||s.j!==23)continue
    if(!current.has(s))current.set(s,mapped(s))
    if(current.get(s))return s
  }
}

let bays,beds
function layout(){
  bays=[]
  function row(road,start,end,count,offset,pitch,depth,lead,use='car'){
    const [u,v]=start
    const length=Math.hypot(end[0]-u,end[1]-v)
    const tx=(end[0]-u)/length,tz=(end[1]-v)/length
    const nx=Math.sign(offset)*tz,nz=-Math.sign(offset)*tx
    for(let index=0;index<count;index++){
      // Paired accessible stalls share a clear transfer strip.
      const gap=use==='mobility'?Math.floor((index+1)/2)*1.30:0
      const t=lead+index*pitch+gap
      const a=u+tx*t+tz*offset,b=v+tz*t-tx*offset
      const [x,z]=lotPoint(a+(tx*pitch+nx*depth)*.5,b+(tz*pitch+nz*depth)*.5)
      bays.push({road,index,count,use,x,z,a,b,tx,tz,nx,nz,pitch,depth})
    }
  }
  for(const [i,[id,x,z]] of runs.entries()){
    const start=points(x,z),end=at(14+i)
    const pitch=i===4?2.406:2.445
    for(const side of [-1,1]){
      const count=i===0&&side<0?21:i===5?24:25
      row(id,start,end,count,side*3.185,pitch,5.04,1.87)
    }
  }
  const ring=1546506147
  row(ring,at(11),at(12),9,-2.61,2.633,4.874,3.727,'mobility')
  row(ring,at(11),at(12),13,3.12,2.46,5,3.61)
  row(ring,at(12),at(13),10,-2.515,2.57,4.941,2.15)
  row(ring,at(1),at(0),14,-3.156,2.459,5.02,2.59)
  row(ring,at(0),at(21),10,-3.156,2.455,5.02,-.38)
  row(ring,[13.23,46.23],[13.23,52.2],3,.12,1.273,2.584,0,'motorcycle')
}
export function druryBays(){
  if(!bays)layout()
  return bays
}
export function bayCorners({a,b,tx,tz,nx,nz,pitch,depth}){
  const x=a+nx*depth,y=b+nz*depth,u=tx*pitch,v=tz*pitch
  return [[a,b],[x,y],[x+u,y+v],[a+u,b+v]]
}

// Taper each planted island with the adjacent row envelopes. Limits
// include the concrete rim. Keep the end caps off the common walkway.
export function druryBeds(){
  return beds??=[
    {start:[34.84,14.8],end:[36.41,74.36],a:1.54,b:1.03},
    {start:[54.33,14.8],end:[55.34,74.36],a:1.26,b:1.14},
    {start:[73.34,14.8],end:[74.36,74.36],a:1.06,b:1.14},
    {start:[91.71,14.8],end:[93.44,73.48],a:.61,b:1.22},
    {start:[110.06,14.8],end:[111.81,72.96],a:1.01,b:.43},
    {start:[128.93,14.8],end:[129.57,72.72],a:1.15,b:.64}
  ]
}

// The separate five-minute drop-off uses the south lay-by parallel
// to the terminal branch of 1546506155. There is no through driveway
// between its path and Te Maketuu Road.
export const dropOff={u:10.87,v:-1.588,pitch:6.34,depth:2.314,count:5}

// Register each pair of heads once for both the lamp field and the
// physical metalwork. These medians sit on the full-strength portion
// of the finished plane, away from all joins to the original DEM.
let poles
export function druryMasts(){
  if(poles)return poles
  poles=[]
  const {c,s}=druryLot
  const yaw=Math.atan2(c,s)
  function add(u,v,yaw,sides,h){
    const [x,z]=lotPoint(u,v)
    const y=druryParkingGrade(x,z,0)+.132
    const heads=sides.map(j=>[x+j*Math.sin(yaw)*1.026,z+j*Math.cos(yaw)*1.026,y+h,h,yaw+(j<0?Math.PI:0)])
    poles.push({x,z,y,h,yaw,heads})
  }
  for(const {start,end} of druryBeds()){
    for(const v of [27,58]){
      const f=(v-start[1])/(end[1]-start[1])
      add(start[0]+(end[0]-start[0])*f,v,yaw,[-1,1],8.116)
    }
  }
  // The west transfer aisle needs asymmetric light towards the
  // crossings. Keep their rear faces clear of the bus interchange.
  for(const v of [12.424,32.054])add(-1.813,v,yaw,[1],7.163)
  add(6.03,-3.864,yaw+Math.PI*.5,[1],7.163)
  return poles
}
