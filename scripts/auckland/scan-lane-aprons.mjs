// Find actual worker openings beside potentially disconnected private lanes.
// Run from the project root. No door is added or turned to find a match.
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {frontagePlan,usableRoad,vehicleAccess} from '../../src/auckland/streetscape-access.js'
import {structureStamp,laneStamp} from '../../src/auckland/architecture-plan-stamp.js'

const {world,get,keys}=district()
const file=join(process.argv[2],'raw.json')
const stats={},rows={}
const count=k=>stats[k]=(stats[k]||0)+1

// Find the nearest eligible vehicle way in front of the measured wall.
// Keep lane dimensions, flags and signatures for the independent checks.
function lane(g){
  const {x,z,nx,nz}=g
  let best,dist=13
  for(const a of world.segments(x,z,19)){
    if(!vehicleAccess(a)||a.flags&80||a.speed>60||a.half<1.05||a.half>3.05)continue
    const tx=(x-a.ax)*a.tx+(z-a.az)*a.tz
    const station=Math.max(0,Math.min(tx,a.len))
    const px=a.ax+a.tx*station,pz=a.az+a.tz*station
    const reach=(px-x)*nx+(pz-z)*nz
    const d=Math.hypot(px-x,pz-z)
    if(reach<d*.65||d-a.half>dist||d-a.half<.68||d<=1.33)continue
    dist=d-a.half
    best=[a.id,a.k,a.half,a.ax,a.az,a.bx,a.bz,tx,a.len,a.flags,laneStamp(a.r),dist]
  }
  return best
}

for(const key of keys){
  const s=get(key)
  if(!s?.b.length||!s.r.some(r=>r[1]===9||r[1]===21))continue
  // Discover on a single local page. Registration rechecks the geometry
  // and navigation with neighbouring pages and established approaches.
  world.tiles.clear()
  world.tiles.set(key,s)
  const b=new District(world,s.x,s.z,1200,0,1)
  for(const m of world.houses(b.cx,b.cz,600)){
    if(![1,2,9].includes(m.r[6]))continue
    if(!world.roadAt(m.x,m.z,34,vehicleAccess))continue
    const f=frontage(b,m)
    if(!(f?.garage||f?.door)||!f.near)continue
    const near=f.near.road
    const privateLane=near.k===9&&vehicleAccess(near)
    if(!privateLane&&(!f.garage||!usableRoad(near)))continue
    count(privateLane?'lane':'street')
    if(f.units||f.court||f.shutters||f.service||f.wing)continue
    const g=f.garage&&lane(f.garage)
    const door=privateLane&&f.door&&lane(f.door)
    if(!(g||door))continue
    if(!privateLane){
      const lot=frontagePlan(b,m)
      if(lot?.drive||lot?.observed||lot?.shared||lot?.unit||lot?.terraces)continue
      count('publicBay')
    }
    if(g)count('bay')
    if(door)count('walk')
    const e=f.front
    const opening=o=>o&&[o.t,o.w,o.y]
    const header=[m.id,m.r[6],structureStamp(m.r),[e.cx,e.cz,e.nx,e.nz,e.w]]
    const entry=[opening(f.garage),opening(f.door),g,door]
    ;(rows[key]??=[]).push([...header,...entry,[near.id,near.k,laneStamp(near.r)],m.r[2]])
  }
  count('pages')
}
console.log(stats)
writeFileSync(file,JSON.stringify(rows))
