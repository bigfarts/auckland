import {shoulderConflict} from './streetscape-shoulder.js'
// Street parking follows the actual sealed width, kerb side, garage
// connections and signed restrictions. A candidate is keyed to survey
// segment endpoints, never to worker, drawing distance or sheet order.
import {halfLength} from './fleet.js'
import {recessAt,recessSpace,rowVisible} from './parking-recesses.js'
import {bayPose,bayCar} from './parking-bay.js'
import {parkingCars} from './parking-cars.js'
import {puhiParking} from './maungawhau-court-cars.js'
import {waddonCars} from './streetscape-waddon-cars.js'
import {nearSegment,hash,noise} from './world.js'
import {accessPaths,vehicleAccess,forecourtBays} from './streetscape-access.js'
import {isRestricted,stopPoint} from './streetscape-survey.js'
import {busStop} from './streetscape-stops.js'
import {streetNodes} from './intersection.js'
import {edenRoad} from './streetscape-eden.js'
import {sealDistance} from './road-footprint.js'
import {princesStalls,princeLane,nearPrinces} from './streetscape-princes.js'
import {crossings,crossingPatch} from './streetscape-level.js'

const types=[0,1,4,2,3,4,3,5,0,0,2,3,4,1,2,6,2,0,5]
const crossing=r=>vehicleAccess(r)||r.k===17
// Named service lanes can carry two-way traffic. Their mouths are wider
// than driveways, and their centre lines often stop at the main road axis.
// Ignore the round end of a lane on the opposite side of the carriageway.
function blocksLane(world,p){
  const {road:r,x,z,k}=p
  const gap=halfLength(k)+1
  const side=Math.sign((x-r.ax)*r.tz-(z-r.az)*r.tx)
  const reach=(u,v)=>((u-r.ax)*r.tz-(v-r.az)*r.tx)*side
  return world.roadAt(x,z,gap,e=>e.k===9&&e.name&&!(e.flags&6)&&
    Math.max(reach(e.ax,e.az),reach(e.bx,e.bz))>r.half*.46)
}
const candidate=road=>road.k>=3&&road.k<=7&&road.speed<=60&&road.flags&128&&!(road.flags&(1|2|4|8|16|64|4096))&&
  road.lanes<=2&&road.half>=4.628&&road.name&&road.len>=6.58

// Off-peak use of the timed curb lanes either side of Dominion Road.
// KartaView 1344029, 1339635. Anchor a row to each observed shop frontage
// so a 3 m centreline fragment does not cut a parking space in half.
// These are candidate bays, never a record of individual vehicles.
const shopping=[
  [-1,1112063988,[2786,2822,2828.28,2834.41,2846.7,2852.55,2914,2920.55,2926.92,
    2939.4,2997.82,3004.02,3010.17,3022.2,3028.62,3035.08,3041.73,
    3082.7,3089.05,3095.21,3101.38,3107.53,3113.86]],
  [1,1112063988,[2924.85,2931.33,3074.28,3080.6]],
  [-1,1112250240,[3174.21,3180.45,3195.76,3202.45]]
]
function* timedBays(road){
  const {ax,az,tx,tz,len,half,id}=road
  // Two complete parallel spaces between the surveyed palm returns.
  // Both centres are outside the nominal 5.7 m through carriageway.
  if(id===26804482){
    if(len>40&&tz>.8)for(const d of [20.93,28.68]){
      const uid=hash(id,d,556),offset=-3.961
      const x=ax+d*tx+offset*tz,z=az+d*tz-offset*tx
      yield {x,z,dx:-tx,dz:-tz,uid,k:types[uid%types.length],road,timed:true}
    }
    return
  }
  if(tz<.8)return
  for(const [sign,key,chainage] of shopping)if(id===key)for(const z of chainage){
    const uid=hash(id,z,556)
    const offset=sign*(half-1.135-.132*noise(uid,16,3))
    const d=(z-az+offset*tx)/tz
    if(d<0||d>=len)continue
    const x=ax+d*tx+offset*tz
    yield {x,z,dx:tx*sign,dz:tz*sign,uid,k:types[uid%types.length],road,timed:true}
  }
}
// Typical occupancy follows nearby building frontage. A close run of
// villas and small shops generates more demand than a park or an empty
// section. Use the same local measurements in every overlapping block.
const frontage=new WeakMap()
function demand(world,road){
  const prior=frontage.get(road)
  if(prior)return prior
  const {tx,tz,half}=road
  const x=(road.ax+road.bx)*.5,z=(road.az+road.bz)*.5
  const weights=[0,0]
  for(const m of world.houses(x,z,58)){
    const dx=m.x-x,dz=m.z-z
    const along=Math.abs(dx*tx+dz*tz)
    if(along>45)continue
    const lateral=dx*tz-dz*tx
    const w=m.c-m.a,h=m.d-m.b
    if(w*h<25||Math.abs(lateral)<half)continue
    const setback=Math.max(0,Math.abs(lateral)-half-.376*(Math.abs(tz)*w+Math.abs(tx)*h))
    if(setback>24)continue
    const mass=Math.min(w*h/88,1.45)
    weights[Number(lateral>0)]+=mass*(1-(along/45)**2)*(1-(setback/24)**2)
  }
  const value=weights.map((a,i)=>Math.min(1,(a+.35*weights[1-i])/5.4))
  frontage.set(road,value)
  return value
}
function* slots(world,road){
  const {ax,az,bx,bz,tx,tz,len,id,half}=road
  const seed=hash(ax+bz,az+bx,id)
  const weights=demand(world,road)
  for(const sign of [-1,1]){
    const use=weights[Number(sign>0)]
    const fill=.218+.368*noise(seed,sign,51)+.485*use*use*(3-2*use)
    let prior=-1,previous=-1
    const pitch=6.035+noise(seed,sign,23)*.876
    const apron=half<4.96?6.326:3.68
    const n=1+Math.floor((len-apron*2)/pitch)
    const start=apron+(len-apron*2-(n-1)*pitch)*noise(seed,100+sign,181)
    for(let i=0;i<n;i++){
      const uid=hash(seed,sign*(i+1),573)
      if(noise(uid,99,2)>Math.min(.956,fill))continue
      let k=types[uid%types.length]
      if(k===previous)k=types[hash(uid,17,8)%types.length]
      if(k===previous&&previous===prior)k=k===2?4:2
      prior=previous
      previous=k
      const offset=(half-1.043-.096*noise(uid,31,631))*sign
      const jitter=Math.min((pitch-5.951)*.45,.219)
      const d=start+i*pitch+(noise(uid,21,840)*2-1)*jitter
      const x=ax+d*tx+offset*tz,z=az+d*tz-offset*tx
      yield {x,z,dx:tx*sign,dz:tz*sign,uid,k,road}
    }
  }
}
// Measured transverse parking on Princes Street. Only the world-space
// key of each bay controls the parked model, colour and small corrections
// in heading. Keep the same clearance on both sides of a streaming seam.
function campusParking(b){
  if(!nearPrinces(b.cx,b.cz,b.size*.5+5))return
  for(const {x,z,dx,dz,v,side} of princesStalls()){
    if(!b.covers(x,z))continue
    const uid=hash(side,v,86391)
    if(noise(uid,31,6)>.792)continue
    const k=[2,4,0,5,1,3,4,2,3,0,5,4,2][uid%13]
    const yaw=Math.atan2(dx,dz)+(noise(uid,14,37)-.5)*.041
    const tx=Math.sin(yaw),tz=Math.cos(yaw)
    const at=(u,t)=>[x+tx*u+tz*t,z+tz*u-tx*t]
    const h=(u,t)=>b.ground(...at(u,t))
    const a=h(-1.33,0),c=h(1.33,0)
    const rate=(c-a)/2.66,bank=(h(0,.807)-h(0,-.807))/1.614
    if(Math.abs(rate)>.157||Math.abs(bank)>.128||Math.abs((a+c)*.5-h(0,0))>.112)continue
    if([-.96,.96].some(t=>sealDistance(b.region,...at(halfLength(k),t),.537)>-.077))continue
    b.cars.push([uid,k,x,(a+c)*.5-.006,z,yaw,Math.atan(rate),bank])
  }
}
// The through lane remains clear at an open parking row. Occupancy,
// body clearance and tyre contact use the same preflight as mapped spaces.
function recessCars(b){
  const sheet=b.region.at(b.cx,b.cz)
  if(!sheet?.recesses)return
  for(const p of sheet.recesses){
    if(!p.occupied.length||!rowVisible(b,p))continue
    for(const [i,code] of p.occupied){
      const pose=bayPose(sheet,recessSpace(sheet,p,i),code)
      if(!b.covers(pose.x,pose.z))continue
      const car=bayCar(b,pose)
      if(!car)continue
      car[3]-=.132 // Street spaces sit at the carriageway's elevation.
      b.cars.push(car)
    }
  }
}

export function streetParking(b){
  roadsideCars(b)
  parkingCars(b)
  waddonCars(b)
}

// Preserve the service-point exclusion even if a sign lies on the
// opposite end of the bay. A fitted flag can move along the kerb by
// 18.38 m plus 4.768 m. Include the same entry and exit clearance around
// that position too. Check only otherwise occupied ordinary spaces.
function boardingConflict(b,{x,z,dx,dz}){
  const stops=b.region.transport
  if(!stops)return false
  for(const p of stops.stops(x,z,56)){
    if(Math.abs((p.x-x)*dz-(p.z-z)*dx)>14)continue
    const q=busStop(b,stopPoint(p))
    if(!q||dx*q.tx+dz*q.tz<.935)continue
    const u=q.kerbX-x,v=q.kerbZ-z,d=u*q.nx+v*q.nz,t=u*q.tx+v*q.tz
    if(d>-.12&&d<3.06&&t> -9.5&&t<29.5)return true
  }
  return false
}

export function roadsideCars(b){
  const world=b.region
  const near=b.size/2+7
  campusParking(b)
  recessCars(b)
  puhiParking(b)
  // Parking facing the shopfront, on the raised concrete rather than
  // on the road surface. Leave a varied fraction of the bays unoccupied.
  for(const bay of forecourtBays(world,b.cx,b.cz,b.size*.5)){
    const {x,z,id,index}=bay
    const uid=hash(id,index,940371)
    if(noise(uid,9,48)>.326+.398*noise(id,19,831))continue
    const sign=noise(uid,0,390)<.16?-1:1
    const dx=bay.tx*sign,dz=bay.tz*sign
    const h=(s,u)=>b.ground(x+dx*s+dz*u,z+dz*s-dx*u)
    const yaw=Math.atan2(dx,dz)+(noise(uid,12,813)-.5)*.052
    const a=h(-1.39,0),c=h(1.39,0)
    const k=[0,3,2,4,0,2,4,5,2,1][uid%10]
    if(Math.abs((a+c)*.5-h(0,0))<.084)
      b.cars.push([uid,k,x,(a+c)*.5+.124,z,yaw,Math.atan((c-a)/2.78),(h(0,.85)-h(0,-.85))/1.7])
  }
  const spots=new Map()
  for(const e of world.segments(b.cx,b.cz,near)){
    if(princeLane(e.id))continue
    const timed=edenRoad(e.id)||e.id===1112250240||e.id===26804482
    if(!timed&&!candidate(e)||world.motorways?.ids.has(e.id))continue
    for(const p of timed?timedBays(e):slots(world,e)){
      if(Math.abs(p.x-b.cx)>near||Math.abs(p.z-b.cz)>near)continue
      if(!p.timed&&shoulderConflict(p,halfLength(p.k)+.21))continue
      spots.set(p.uid,p)
    }
  }
  if(!spots.size)return
  const corners=[...streetNodes(b,18)]
  const rails=crossings(world,b.cx,b.cz,near+14)
  const paths=accessPaths(b,7),drives=paths.filter(p=>p.drive)
  // A roller door close to the kerb still needs room to turn out.
  if(paths.garageCuts)drives.push(...paths.garageCuts)
  for(const p of spots.values()){
    const {x,z,uid,road,dx,dz,k}=p
    if(!b.covers(x,z))continue
    // Sight lines to the flashing heads and half barriers extend
    // beyond the crossing box, especially at a skewed multi-track site.
    if(rails.some(q=>crossingPatch(q,x,z,11.74)||q.rows.some(t=>(t.x-x)**2+(t.z-z)**2<14.13**2)))continue
    if(corners.some(j=>(j.x-x)**2+(j.z-z)**2<(j.branch?(p.timed?9.12:14):j.gate?11:7)**2))continue
    if(!p.timed&&(isRestricted(world,x,z,road)||recessAt(world,x,z,1.63)))continue
    if(sealDistance(world,x,z)>-.975)continue
    if(world.roadAt(x,z,5.64,crossing,true)||blocksLane(world,p))continue
    if(drives.some(q=>nearSegment(x,z,q.ax,q.az,q.bx,q.bz)<((p.timed?2.75:3.41)+q.half)**2))continue
    if(world.blocked(x,z,1.445))continue
    const bend=world.roadAt(x,z,8.127,r=>r.k>=3&&r.k<=8&&
      Math.abs(r.tz*dx-r.tx*dz)>.081&&!(r.flags&6),true)
    if(bend)continue
    if(world.roadAt(x,z,2.96,e=>e.k<=8&&e.id!==road.id&&Math.abs(e.tx*dx+e.tz*dz)<.913))continue
    if(world.roadAt(x,z,1.38,e=>e.k>=10&&e.k<=14&&!(e.flags&6),true))continue
    let ok=true
    // Also check the other block's candidates at bends and lay-by ends.
    for(const q of spots.values()){
      if(uid>q.uid&&(q.x-x)**2+(q.z-z)**2<5.928**2){ok=false;break}
    }
    if(!ok)continue
    const y=b.ground(x,z)
    if(y<.3||world.motorways?.obscures(x,z,y,1.88,1.36))continue
    const h=(r,u)=>b.ground(x+r*dx+u*dz,z+r*dz-u*dx)
    const a=h(-1.427,0),c=h(1.427,0)
    const rate=(c-a)/2.854,bank=(h(0,.832)-h(0,-.832))/1.664
    if(Math.abs(rate)>.23||Math.abs(bank)>.113||Math.abs((a+c)*.5-y)>.063)continue
    if(!p.timed&&boardingConflict(b,p))continue
    const yaw=Math.atan2(dx,dz)+(noise(uid,88,73)-.5)*.031
    b.cars.push([uid,k,x,Math.max(y-.042,(a+c)*.5)-.008,z,yaw,Math.atan(rate),bank])
  }
}
