// node test/frontage-conflicts.mjs
// Compare the worker's generated entrances, service lanes, paving,
// parcel runs and vegetation in the same frame at walking resolution.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {onPad} from '../scripts/auckland/shop_sites.mjs'
import {District} from '../src/auckland/batch.js'
import {accessPaths,forecourts,frontagePlan} from '../src/auckland/streetscape-access.js'
import {frontageFences,propertySpans} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {arcades} from '../src/auckland/architecture-arcades.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {parkingFront} from '../src/auckland/architecture-shop-aisle.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {nearSegment} from '../src/auckland/world.js'
import {treesIn} from '../src/auckland/forest.js'
import {treeForm} from '../src/auckland/vegetation-packet.js'

const {world,area}=district()
const building=(x,z,id)=>world.houses(x,z,24,true).find(m=>m.id===id)
const pads=(x,z)=>[...forecourts(world,x,z,35)]
const stats={doors:0,apron:0,paths:0,trees:0}

// The approach to the Albany Veterinary Hospital is off Albany Highway,
// on the opposite side of its car park from the main carriageway. Its
// northern boundary separates it from a neighbouring residential court.
for(const [x,z,id,name,nx,nz] of [
  [-4941,-13136,3908334,'Albany Highway',.999,-.044],
  [879,-8142,3907156,'Shea Terrace',-.687,-.726]
]){
  area(x,z,240)
  const b=new District(world,x-35,z-35,70,0,1),m=building(x,z,id)
  const lines=edges(corners(m.r[1],m.s))
  const faces=arcades(b,m,lines,profile(m))
  assert.equal(faces.size,1)
  const [[e,a]]=faces
  assert.equal(a.court,name)
  assert(e.nx*nx+e.nz*nz>.998)
  const entries=a.units.filter(u=>u.access)
  assert.equal(entries.length,1)
  assert.equal(entries[0].label.name,m.r[9])
  const t=entries[0].threshold
  const site=pads(x,z)
  for(let d=.12;d<2.54;d+=.147){
    const u=t.x+e.nx*d,v=t.z+e.nz*d
    assert(site.some(p=>onPad(p,u,v)))
    assert(!world.blocked(u,v,.083))
  }
  if(id===3908334){
    const runs=propertySpans(b,survey(b,31),accessPaths(b,15))
    const rear=runs.find(s=>Math.abs(s.p.x+4939.6)<.001&&Math.abs(s.p.z+13151.525)<.001)
    assert(rear&&rear.r-rear.l>18.95)
    assert(!site.some(p=>onPad(p,-4941.55,-13149.1)))
  }
  stats.doors++
}
// The Harakeke House car park wraps onto a second service frontage.
area(10972,15058,240)
const hall=building(10972,15058,4105100)
assert(!parkingFront(world,hall,edges(corners(hall.r[1],hall.s))))

// The Thai Noodles display and doorway cover a gap between the upper
// Eden View wings. Test the full width between existing asphalt rows.
area(-126,2854,240)
const paving=pads(-126,2854)
for(let t=-.91;t<=3.44;t+=.09)for(let d=.07;d<5.83;d+=.14){
  const x=-125.626-.25934*t-.96579*d,z=2852.418+.96579*t-.25934*d
  assert(paving.some(p=>onPad(p,x,z)),[x,z].join())
  stats.apron++
}

// A divided frontage must stop at the lane. Check all three approaches
// and a real garage connection, including a joint between road chords.
area(-2351,-7372,240)
for(const level of [0,1]){
  const b=new District(world,-2400,-7420,100,level,1)
  for(const id of [3846237,3846238,3846239]){
    const m=building(-2347,-7373,id),q=frontagePlan(b,m)
    assert.equal(q.road.id,323014070)
    assert(q.foot&&q.lane)
    if(id===3846238)assert(q.drive)
    for(const p of [q.foot,q.drive])if(p){
      const {ax,az,bx,bz,half}=q.road
      assert(Math.sqrt(nearSegment(p.bx,p.bz,ax,az,bx,bz))<=half)
      stats.paths++
    }
  }
  for(const f of frontageFences(b)){
    assert(nearSegment(-2352.271,-7369.866,f.ax,f.az,f.bx,f.bz)>4)
    assert(nearSegment(-2355.82,-7373.51,f.ax,f.az,f.bx,f.bz)>4)
  }
}

// On The Parade a third frontage in the gap already supplies the slab.
area(13702,1544,240)
const parade=pads(13702,1544).filter(p=>onPad(p,13702.3,1544.5))
assert(parade.some(p=>p.shop&&p.w<2))
assert(!parade.some(p=>p.sealed))

// On Godley Road the public walk between Green Bay Pharmacy and
// New World should continue to the car park. Leave its far side alone.
area(-6448,8100,240)
const strip=pads(-6441,8102).filter(p=>p.sealed)
const walk=world.roadAt(-6441,8102,1.2,r=>r.k===12,true)
assert.equal(walk.road.id,1213500854)
for(let t=.16;t<3.14;t+=.16){
  const u=-6439.4-.96414*t,v=8101.9+.265395*t
  assert(!strip.some(p=>onPad(p,u+.133,v+.482)))
  for(let d=0;d<1.64;d+=.13){
    const x=u-.265395*d,z=v-.96414*d
    assert(strip.some(p=>onPad(p,x,z)))
    assert(!world.blocked(x,z,.05))
    stats.apron++
  }
}

// Godley Road has an explicit broadleaved tree on the paved forecourt.
// Preserve the survey height and stem, with a raised crown and a grate.
for(const level of [0,1]){
  const b=new District(world,-6480,8100,60,level,1)
  treesIn(b)
  const t=b.crowns.filter(t=>t.key===4013953825)
  assert.equal(t.length,1)
  const [tree]=t
  assert(tree.tagged&&tree.well?.shop&&tree.raised)
  assert.equal(treeForm(tree),'road-standard')
  assert(Math.hypot(tree.x+b.ox+6448.1,tree.z+b.oz-8100.2)<.001)
  assert.equal(tree.h,4)
  assert(b.batches.get('plantBed')?.i.length>0)
  stats.trees++
}
console.log(stats)
