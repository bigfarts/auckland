// node test/rail-turnback.mjs
// Verify the modelled light-engine movement at The Strand, including
// both reversals off the passenger platform and the final coupling.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../vendor/three/three.module.js'
import {Timetable,regionalLength} from '../src/auckland/train-schedule.js'
import {formation} from '../src/auckland/train-layout.js'
import {carPose} from '../src/auckland/train-position.js'
import {platformAt} from '../src/auckland/station-index.js'
import {Fleet} from '../src/auckland/train-fleet.js'

const source=readFileSync(new URL('../Auckland-data/rail.js',import.meta.url),'utf8')
const table=new Timetable(JSON.parse(gunzipSync(Buffer.from(source.split('"')[3],'base64'))))
const date=Date.UTC(2027,1,15)
// The Thursday and Friday extras take the second rake. Test every
// calendar for accidental reuse while another regional train is active.
const days=new Set()
for(const [ymd,n] of Object.entries(table.calendar)){
  if(days.has(n))continue
  days.add(n)
  table.set(Date.UTC(+ymd.slice(0,4),+ymd.slice(4,6)-1,+ymd.slice(6)),0)
  const release=[-Infinity,-Infinity]
  for(const row of table.active.filter(q=>!q.trip.route.units).sort((a,b)=>a.start-b.start)){
    assert.ok(release[row.rake]<=row.start,'No duplicate Te Huia sets in use')
    if(row.previous)assert.equal(row.rake,row.previous.rake)
    release[row.rake]=row.end
  }
}
const thursday=table.set(date+3*86400000,58000).filter(t=>!t.route.units)
assert.deepEqual(new Set(thursday.map(t=>t.rake)),new Set([0,1]))
const active=t=>table.set(date,t).find(q=>q.id===6||q.id===0)
const world={near(){return []}},fleet=Object.create(Fleet.prototype)
Object.assign(fleet,{consists:[],radius:396})
const pose=new T.Matrix4()
const cars=formation(table.services[6].route)
const mark=table.services[0].end
const start=table.services[6].times[0]
const incoming=active(mark-.01)
const previous=[0,4,3,2,1].map(i=>{
  const car=formation(incoming.route)[i]
  const m=new T.Matrix4()
  carPose(world,incoming,car,m)
  return m
})
const stop=active(mark)
assert.equal(stop.stop,'9241')
assert.equal(stop.doors,1)
assert.ok(stop.awaiting&&stop.shunt)
for(const [i,car] of cars.entries()){
  carPose(world,stop,car,pose)
  const m=previous[i].elements
  for(const [k,n] of pose.elements.entries())assert.ok(Math.abs(n-m[k])<.0002,
    'Same orientation and position through service handoff')
}
const routes=new Map()
for(const r of table.routes)if(r.units){
  const d=r.closest(2658,-862,72)
  if(d)routes.set(d.distance,r)
}
const others=[...routes.values()]
let clearance=Infinity,count=0,distance=0,points=0
const between=table.strand.bypass
const last=new T.Vector3(),here=new T.Vector3()
const d=.25
for(let elapsed=0;elapsed<750;elapsed+=d){
  const q=active(mark+elapsed),shunt=q.shunt
  const moving=fleet.scan([q],2648,6,-855)
  carPose(world,q,cars[0],pose)
  here.setFromMatrixPosition(pose)
  if(elapsed){
    const step=last.distanceTo(here)
    assert.ok(step<d*4.3,'No jumps when reversing through a turnout')
    if(step>.001)assert.ok(moving,'A moving engine invalidates its instances')
    distance+=step
  }
  last.copy(here)
  if(!shunt)continue
  if(shunt.speed>0){
    assert.equal(q.doors,0)
    assert.ok(shunt.speed<4.3)
    assert.ok(Math.abs(shunt.acceleration)<.23)
  }
  if(shunt.route===between){
    points++
    assert.equal(shunt.detached,true)
    assert.equal(shunt.direction,1)
    if(Math.abs(here.x-2648)<45)assert.ok(Math.abs(here.z-q.z)>5)
  }
  if(elapsed>=645&&elapsed<706){
    const parked=q.route.point(q.s+cars[1].offset)
    assert.ok(Math.abs(Math.hypot(parked.x-here.x,parked.z-here.z)-
      (cars[1].size+cars[0].size)*.5)<.012,'The paired couplers meet')
  }
  const m=pose.elements
  for(const u of [-9,-4,0,4,9]){
    const x=m[12]+u*m[8],y=m[13]+u*m[9],z=m[14]+u*m[10]
    for(const s of [-1,1]){
      const px=x+1.405*s*m[0],pz=z+1.405*s*m[2]
      assert.equal(platformAt(px,pz,y+.746),null)
    }
    if(elapsed%2===0)for(const r of others){
      const p=r.closest(x,z,40)
      if(p)clearance=Math.min(clearance,p.distance)
    }
    count++
  }
}
assert.ok(clearance>5&&points>300)
assert.ok(distance>790&&distance<825)
assert.equal(table.departures('The Strand',1)[0].eta,start-mark-750+d-600)
assert.equal(active(start-602).doors,0)
const open=active(start-590)
assert.ok(!open.awaiting&&!open.shunt)
assert.equal(open.doors,1)
assert.equal(open.s,0)
assert.equal(open.route.length,regionalLength)
fleet.scan([open],2648,6,-855)
assert.equal(fleet.scan([open],2648,6,-855),false)
console.log(count,'body positions,',distance.toFixed(2),'m run-round,',clearance.toFixed(2),'m to nearest through line')
