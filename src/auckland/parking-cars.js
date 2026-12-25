// Surveyed surface parking. The costly clearance and occupancy tests
// run once at data preparation time. Keep the worker on the same 60 m
// ownership as all other parked vehicles, including at sheet boundaries.
import {bankParked} from './architecture-landing-cars.js'
import occupancy from './parking-occupancy.js'
import {parkingSurface} from './parking-surface.js'
import {bayPose,bayCar} from './parking-bay.js'
import {courtNear,courtBays} from './architecture-party-court.js'
import {druryParked} from './station-drury-cars.js'

const cache=new WeakMap()
const key=(x,z)=>Math.floor(x/60)*65536+Math.floor(z/60)
export function bayCheck(crc,p){
  for(let i=0;i<8;i++)crc=Math.imul(crc^p[i],16777619)
  return crc>>>0
}
function index(tile){
  if(cache.has(tile))return cache.get(tile)
  const row=occupancy[tile.i+'_'+tile.j]
  if(!row){cache.set(tile,null);return}
  const {areas}=parkingSurface(tile)
  const bytes=atob(row[1]),pages=new Map()
  let crc=0,item=-1
  for(let j=0;j<bytes.length;){
    let shift=0,part
    do{
      part=bytes.charCodeAt(j++)
      item+=(part&127)<<shift
      shift+=7
    }while(part&128)
    let code=bytes.charCodeAt(j++)
    if(!code){
      code=bytes.charCodeAt(j++)
      code|=(bytes.charCodeAt(j++)-128)<<8
    }
    const p=tile.a[item]?.[2]
    if(!p||p.length!==10){cache.set(tile,null);return}
    crc=bayCheck(crc,p)
    if(areas[item]!==2)continue
    const pose=bayPose(tile,p,code)
    const id=key(pose.x,pose.z)
    if(!pages.has(id))pages.set(id,[])
    pages.get(id).push(pose)
  }
  // Refuse stale indices when an updated source sheet has other ways.
  const found=crc===row[0]?pages:null
  cache.set(tile,found)
  return found
}
export function* occupiedSpaces(b){
  const r=b.size*.5
  for(const s of b.region.near(b.cx,b.cz,r)){
    const pages=index(s)
    if(!pages)continue
    for(let x=Math.floor((b.cx-r)/60);x<Math.ceil((b.cx+r)/60);x++)
      for(let z=Math.floor((b.cz-r)/60);z<Math.ceil((b.cz+r)/60);z++){
        const poses=pages.get(x*65536+z)
        if(poses)for(const p of poses)if(b.covers(p.x,p.z))yield p
      }
  }
}
export function parkingCars(b){
  for(const pose of occupiedSpaces(b)){
    const car=bayCar(b,pose)
    if(car)b.cars.push(car)
  }
  const court=courtNear(b)
  if(court)for(const [p,code] of courtBays){
    const pose=bayPose(court,p,code)
    if(!b.covers(pose.x,pose.z))continue
    const car=bayCar(b,pose)
    if(car)b.cars.push(car)
  }
  for(const pose of bankParked(b)){
    const car=bayCar(b,pose)
    if(car)b.cars.push(car)
  }
  for(const pose of druryParked(b)){
    const car=bayCar(b,pose)
    if(car)b.cars.push(car)
  }
}
