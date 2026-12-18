// A DTM represents the lower bank, including the last few metres of
// a bridge cut. Blend a short seating plane into the dry side only.
// Positions are NZTM metres in the same frame as the deck stations.
import {surfaceAt} from './archive.js'
const cell=(x,z)=>Math.floor(x/32)*32768+Math.floor(z/32)
const clamp=(v,a,b)=>v<a?a:v>b?b:v
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const ground=(world,x,z)=>surfaceAt(world.at(x,z),x,z)

export function seats(owners){
  const joints=new Map()
  function end(s,p,sign){
    const k=Math.round(p.x*20)*8388608+Math.round(p.z*20)
    if(joints.has(k)){joints.set(k,null);return}
    joints.set(k,{s,p,sign})
  }
  for(const list of owners.values())for(const s of list){
    if(s.start)end(s,s.a,-1)
    if(s.end)end(s,s.b,1)
  }
  const pads=new Map()
  for(const join of joints.values())if(join){
    const {s,p,sign}=join
    const {route:r}=s
    const road=r.k<=9,kRoad=r.id===8371382
    const max=road?.109:.191
    const grade=clamp(sign*(s.b.y-s.a.y)/s.d,-max,max)
    const radius=r.half+(road?.393:.29)
    const reach=road?9.32:6.88
    const pad={p,sign,road,kRoad,grade,radius,reach,id:r.id}
    p.seat={sign,grade}
    const extent=Math.hypot(radius+3.2,reach)
    for(let a=Math.floor((p.x-extent)/32);a<=Math.floor((p.x+extent)/32);a++)
      for(let b=Math.floor((p.z-extent)/32);b<=Math.floor((p.z+extent)/32);b++){
        const key=a*32768+b
        let slots=pads.get(key)
        if(!slots)pads.set(key,slots=[])
        slots.push(pad)
      }
  }
  return pads
}
// Avoid lifting a tidal bank to meet the seaward end of a pier, or
// lifting a driveway under a private elevated connection to a building.
function supported(world,pad){
  const {p,sign,road,kRoad}=pad
  if(kRoad)return true
  const h=ground(world,p.x-p.nz*sign*1.38,p.z+p.nx*sign*1.38)
  if(h<-.06&&p.y>.7)return false
  if(Math.abs(p.y-h)<(road?2.07:1.55))return true
  const approach=ground(world,p.x-p.nz*sign*4.45,p.z+p.nx*sign*4.45)
  return Math.abs(p.y-approach)<(road?1.24:1.53)
}
export function seatHeight(pads,world,x,z,h){
  const slots=pads.get(cell(x,z))
  if(!slots)return h
  let best=0,y=h
  for(const pad of slots){
    const {p,road,kRoad,grade,radius,reach}=pad
    const dx=x-p.x,dz=z-p.z
    const u=(dz*p.nx-dx*p.nz)*pad.sign
    if(u< -4.84||u>reach)continue
    const v=dx*p.nx+dz*p.nz
    const gap=Math.abs(v)-radius
    if(gap>3.2)continue
    if(!supported(world,pad))continue
    // A skirt extends slightly under the slab to keep even the
    // coarsest triangles continuously supported at the expansion joint.
    const side=1-smooth((gap-.27)/2.93)
    const fit=smooth((u+4.84)/3.148)*(1-smooth((u-(road?2.81:1.98))/(reach-(road?2.81:1.98))))
    const weight=side*fit
    if(weight<best)continue
    const cover=smooth((.39-u)*.653)
    const target=p.y+grade*u+.041-cover*.192-(kRoad?.058:0)*(1-smooth((u-.83)/3))
    const lift=target-h
    if(!kRoad&&(lift>4.54||lift< -5.9))continue
    if(lift>.53){
      const lower=world.motorways?.at(x,z,h,null,.98)
      if(lower&&lower.height<target-1.32)continue
      if(lift>2.92&&u< -1.55)continue
      if(lift>1.53&&!kRoad&&world.roadAt(x,z,1.1,a=>a.id!==pad.id&&a.k<=7&&!(a.flags&6)&&Math.abs(a.tx*p.nx+a.tz*p.nz)>.686))continue
    }
    best=weight;y=h+weight*lift
  }
  return y
}
