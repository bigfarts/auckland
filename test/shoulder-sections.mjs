// node test/shoulder-sections.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {footwayOffset,vergeLanes} from '../src/auckland/streetscape-verge.js'
import {walkLines} from '../src/auckland/streetscape-sections.js'
import {shoulderPlan} from '../src/auckland/streetscape-shoulder.js'
import {fitShoulderSections} from '../src/auckland/streetscape-road-fit.js'

const {world,get,area}=district()
area(14355,13231,320)
const main=318180314,split=665025731
const left=get('11_11'),right=get('12_11')
function road(tile,id){
  const [key,k,w,lanes,flags,speed,,p]=tile.r.find(r=>r[0]===id)
  return {id:key,k,w:w*.01,lanes,flags,speed,p,x:tile.x,z:tile.z}
}
function lines(q){
  const {id,p,x,z,w}=q
  const d=w*.5+footwayOffset(q,1)
  const walk=walkLines(id,p,x,z,d)
  assert(walk)
  for(const part of walk.values())assert(part.adjusted)
  return [...walk.values()].flatMap(a=>a.lines)
}
const a=road(left,main),b=road(right,main)
assert.equal(a.w,13.6)
assert.equal(b.w,a.w)
assert.equal(footwayOffset(a,1),2.98)
assert.equal(footwayOffset({...a,w:9.78},1),1.27)
assert.equal(footwayOffset(left.r.find(r=>r[0]===main),1),2.98)
assert.equal(footwayOffset(a,-1),1.27)
assert.equal(road(left,665025730).flags&768,0)
assert.equal(road(left,split).flags&768,256)
const before=JSON.stringify(left.c)
assert.equal(fitShoulderSections(left,11,11),false)
assert.equal(JSON.stringify(left.c),before)
const north=lines(a)
assert.equal(north.length,3)
assert.deepEqual(lines(b),north)
const walk=[...lines(road(left,split)),...north]
let count=0,last=[14292.45,13210.95]
for(const {ax,az,bx,bz} of walk){
  assert.deepEqual([ax,az],last)
  const n=Math.ceil(Math.hypot(bx-ax,bz-az)*8)
  let prev=world.terrain(ax,az)
  for(let i=1;i<=n;i++){
    const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n
    const y=world.terrain(x,z)
    assert(!world.blocked(x,z,.36))
    assert(Math.abs(y-prev)<.08)
    prev=y
    count++
  }
  last=[bx,bz]
}
assert.deepEqual(last,[14401.85,13246.4])
const segment=[...world.segments(14355,13231,28)].find(r=>r.id===main&&r.vertex===2)
assert.deepEqual(vergeLanes(segment),[north[0]])
// Four aerial controls across the planted strip. Offsets follow
// the north frontage, so the chord is oblique to this reference frame.
const point=(u,d)=>[14355.4+.96761727*u-.25242190*d,13231+.25242190*u+.96761727*d]
const {ax,az,bx,bz}=north[0]
for(const [u,kerb,path] of [[-10,7.1,4.22],[0,6.82,3.89],[14,6.55,3.77],[16,6.6,3.75]]){
  const [x,z]=point(u,path)
  const offset=Math.abs((x-ax)*(bz-az)-(z-az)*(bx-ax))/Math.hypot(bx-ax,bz-az)
  assert(offset<.32)
  assert(Math.abs(sealDistance(world,...point(u,kerb)))<.31)
}
for(let z=13232;z<13283;z+=.125)
  assert(Math.abs(sealDistance(world,14399.99,z,4)-sealDistance(world,14400.01,z,4))<.055)
const paint=shoulderPlan(a)
assert.equal(paint.white.length,12)
assert.equal(shoulderPlan(b),paint)
assert(!shoulderPlan({...b,w:9.78}))
let metres=0
for(const p of paint.white)for(let j=2;j<p.length;j+=2){
  const dx=p[j]-p[j-2],dz=p[j+1]-p[j-1]
  const d=Math.hypot(dx,dz)*.05
  metres+=d
  for(let t=0;t<=d;t+=.25){
    const x=paint.x+.05*(p[j-2]+dx*t/d),z=paint.z+.05*(p[j-1]+dz*t/d)
    assert(sealDistance(world,x,z)<-1)
  }
}
assert(metres>500)
console.log('Flat Bush School Road',count,'walk samples,',Math.round(metres),'m of shoulder paint')
