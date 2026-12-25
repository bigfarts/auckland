// node test/station-victoria.mjs
// Verify the actual portal faces in addition to the controller walks in
// station-footing. Height alone cannot detect a wall across a doorway.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {District} from '../src/auckland/batch.js'
import {district} from './district.mjs'
import {groundPoint,localPoint} from '../src/auckland/station-index.js'
import {connections} from '../src/auckland/station-routes.js'
import {undergroundRooms} from '../src/auckland/station-city-access.js'
import {portal,kerb,rampPoint} from '../src/auckland/station-victoria-grade.js'
import {cityEntries} from '../src/auckland/station-city-entries.js'
import {stationPassages} from '../src/auckland/station-passages.js'
import {stationBlocked} from '../src/auckland/station-walk.js'
import {retainingIndex} from '../src/auckland/streetscape-retaining.js'
import {groundAt} from '../src/auckland/streetscape-height.js'

const {world,area}=district()
const {s,exits}=undergroundRooms.find(o=>o.exits?.a.balconyExit==='Victoria Street')
const door=exits.a,ramp=connections.find(q=>q.s===s&&q.from[0]===portal.x)
assert(!door.flight&&!door.count&&!ramp.count)
for(const q of [door,ramp])assert(q.rise/q.span>.05&&q.rise/q.span<.061)
assert.equal(door.to[2],ramp.y)
area(s.x,s.z,275)
const sheet=world.at(...groundPoint(s,portal.x,portal.z))
assert.equal(retainingIndex(world,sheet).edges.filter(e=>e.spec==='victoria').length,3)
for(const side of [-1,1]){
  const p=rampPoint(side,.4)
  assert.equal(stationBlocked(...groundPoint(s,p.x-side*.18,p.z),p.y),true)
}
const jamb=groundPoint(s,portal.x-2.14,portal.z-.756)
assert.equal(stationBlocked(...jamb,portal.y),true)

let probes=0,points=0
for(const level of [0,1,2]){
  const b=new District(world,1200,-960,120,level,1)
  stationPassages(b)
  cityEntries(b)
  const faces=[]
  for(const {p,i,n,id} of b.finish().parts){
    const vertices=[]
    for(let k=0;k<p.length;k+=3){
      const [u,v]=localPoint(s,p[k]+b.ox,p[k+2]+b.oz)
      if(id==='pierFace'&&v<portal.z)assert(Math.hypot(n[k],n[k+1],n[k+2])>.99)
      vertices.push(new Vector3(u,p[k+1],v))
    }
    for(let k=0;k<i.length;k+=3)faces.push([vertices[i[k]],vertices[i[k+1]],vertices[i[k+2]]])
  }
  const ray=new Ray(),hit=new Vector3()
  function trace(u,y,v,dx,dy,dz,blocked=true){
    probes++
    ray.origin.set(u,y,v)
    const len=ray.direction.set(dx,dy,dz).length()
    ray.direction.normalize()
    const wall=faces.some(([a,b,c])=>ray.intersectTriangle(a,b,c,false,hit)&&hit.distanceTo(ray.origin)<len)
    assert.equal(wall,blocked,[level,u,y,v,dx,dy,dz].join(' '))
  }
  for(const d of [-1.74,0,1.74]){
    // Cross the height break where the arch and the upper glass meet.
    for(const y of [.22,1.67,2.44,3.76])trace(portal.axis+d,portal.y+y,portal.z+1.35,0,0,-2.7,y>3)
  }
  // The upper walk must not sag toward the underground route before
  // rising to the crossing. Compare actual worker triangle heights.
  for(const side of [-2,0,2]){
    let last
    for(let i=1;i<=60;i++){
      const upper=groundAt(b,...groundPoint(s,portal.x+side,portal.z+i*.12))
      if(last!==undefined)assert(upper-last>-.004&&upper-last<.047)
      last=upper
    }
  }
  for(let i=1;i<160;i++){
    const t=i/160,p=rampPoint(0,t)
    for(const d of [-1.58,0,1.58]){
      const upper=groundAt(b,...groundPoint(s,portal.axis+d,door.from[1]+t*(portal.z-door.from[1])))
      assert(upper-door.y-t*door.rise>3.71)
      const bed=groundAt(b,...groundPoint(s,p.x+d,p.z))
      assert(bed+.132<p.y)
      points++
    }
    if(i%7===1){
      trace(p.x,p.y+.058,p.z,0,-.086,0)
      if(p.high-p.y>1.82)for(const side of [-1,1])trace(p.x,p.y+1.67,p.z,side*3.5,0,0)
    }
  }
}
console.log(points,'ramp and passage clearances,',probes,'entrance rays')
