// Both paths parallel to Waddon Place, full bed profiles and four
// tyre contacts per occupied stall. Use --mesh to check all nearby
// buildings, lamp columns and road furniture against each vehicle.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {streetParking} from '../src/auckland/parking.js'
import {treesIn} from '../src/auckland/forest.js'
import {raisedPalms} from '../src/auckland/vegetation-island-palms.js'
import {parkingDistance} from '../src/auckland/vegetation-parking-beds.js'
import {waddonBays,bayInSheet,waddonBeds,waddonPoint,waddonLocal} from '../src/auckland/streetscape-waddon.js'
import {waddonParked} from '../src/auckland/streetscape-waddon-cars.js'
import {common,conflict,inSpace,body,overlaps,contacts} from '../scripts/auckland/parking_rules.mjs'
import {addPages,scanPage,insert,neighbour} from '../scripts/auckland/parking_collision.mjs'

const {world,get,area}=district()
area(4160,12756,780)
const tile=get('3_10'),mesh=process.argv.includes('--mesh')
const stalls=[...waddonBays()].map(p=>bayInSheet(tile,p.frame))
const pages=new Map(),map=new Map(),seen=new Set()
const stats={beds:waddonBeds.length,stalls:stalls.length,cars:0,palms:0,triangles:0,probes:0,contact:0,step:0}
const errors=[]
for(const [x,z] of raisedPalms){
  const d=Math.min(...waddonBeds.map(q=>parkingDistance(q,x,z)))
  if(d>-.277)errors.push(['stem too close to kerb',x,z,d])
  stats.palms++
}
const position={x:0,z:0,y:0}
const stream=Object.assign(Object.create(Stream.prototype),{
  world,traffic:{used:false},trains:{},marina:{},mat:{},view:{camera:{position}},
  gardenSteps:{at:()=>-Infinity,rebuild(){}},obstacles:new Map(),groups:new Map(),ready:[],
  reindex:true,stats:{compile:0}
})

for(let x=3960;x<=4320;x+=60)for(let z=12660;z<=12780;z+=60){
  const block=level=>new District(world,x,z,60,level,1)
  const b=block(0),far=block(2)
  const poses=[...waddonParked(b)]
  const ids=new Set(poses.map(p=>p.id))
  streetParking(b)
  streetParking(far)
  const ctx=common(b)
  for(const p of poses){
    const select=t=>t.cars.find(c=>p.id===c[0])
    const a=select(b),d=select(far)
    assert(a&&d,'unstable levels '+p.id)
    assert(!seen.has(p.id),'duplicate car')
    seen.add(p.id)
    const q=body(a),r=body(d)
    stats.cars++
    const {residual,peak}=contacts(b,q)
    stats.contact=Math.max(stats.contact,residual,contacts(far,r,false))
    if(peak>.093)errors.push(['support',q.id,peak])
    if(!stalls.some(ring=>inSpace(tile,ring,p)))errors.push(['over line',p.id])
    const why=conflict(ctx,q)
    if(why)errors.push([why,p.id,...waddonLocal(p.x,p.z)])
    for(const bed of waddonBeds)if(overlaps(q,{...bed,w:bed.width*.5,d:bed.length*.5},.08))
      errors.push(['planter',p.id])
    if(neighbour(map,q))errors.push(['car',p.id])
    insert(map,6.6,q)
    b.obstacles.push([q.x,q.z,q.w,q.d,p.yaw])
    if(mesh)addPages(world,pages,q)
  }
  for(const car of b.cars)if(!ids.has(car[0])&&neighbour(map,body(car)))errors.push(['duplicate',car[0]])
  streetscape(b)
  treesIn(b)
  stream.groups.set(x+'_'+z,{solids:b.obstacles})
  for(const id of ['plantBed','kerb']){
    const m=b.batches.get(id)
    if(!m)continue
    stats.triangles+=m.i.length/3
    assert(m.p.every(Number.isFinite)&&m.n.every(Number.isFinite))
    for(let i=0;i<m.n.length;i+=3)assert(Math.hypot(m.n[i],m.n[i+1],m.n[i+2])>.98,id)
  }
}
stream.apply()
if(mesh){
  const all={blocks:0,triangles:0,cars:0}
  for(const page of pages.values())scanPage(world,page,all)
  for(const page of pages.values())for(const q of page.list)if(q.skip)errors.push([q.skip,q.id])
  console.log(all)
}
for(const [l,r,v] of [[-96,45,-2.065],[-121,43,11.16],[65,130,-2.06],[65,130,11.24]]){
  for(const delta of [-.26,0,.26])for(const s of [-1,1]){
    let prior,blocked=false
    for(let t=0;t<r-l;t+=.109){
      const u=s>0?l+t:r-t
      const [x,z]=toVilla(...waddonPoint(u,v+delta))
      const y=stream.floor(x,z,prior)
      if(prior!=null){
        const stop=stream.blocked(x,z,prior)
        if(stop&&!blocked)errors.push(['walk',u,v+delta])
        blocked=stop
        stats.step=Math.max(stats.step,Math.abs(y-prior))
      }
      prior=y
      position.x=x;position.z=z;position.y=y+1.67
      stats.probes++
    }
  }
}
console.log(stats,errors.slice(0,20))
assert.equal(errors.length,0)
assert.equal(stats.stalls,308)
assert(stats.cars>=180&&stats.palms>=18&&stats.contact<.037&&stats.step<.052)
