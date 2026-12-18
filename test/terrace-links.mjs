// node test/terrace-links.mjs
// LINZ 7.5 cm BA31 1000 2742, 2940. Six homes on the Toitu Place
// walkway, four beside Rangatira Road, four behind the parking court.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {accessFinish} from '../src/auckland/access-surface.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {streetParking} from '../src/auckland/parking.js'

const {world,area}=district()
let homes=0,legs=0,probes=0
const gap=(p,x,z)=>nearSegment(x,z,p.ax,p.az,p.bx,p.bz)
for(const [id,x,z,n,way] of [
  [-1040404203,-4305.2,-6967.25,6,850052333],
  [-1040968630,-5000.8,-5879.8,4,1245137696],
  [-1040968628,-5041.4,-5851.6,4,1040957720],
  [-1210224067,-13262.4,699.1,6,null]
]){
  area(x,z,214)
  const m=[...world.houses(x,z,2,true)].find(h=>h.id===id)
  const block=level=>new District(world,x-33,z-33,66,level,1)
  const b=block(0),f=frontage(b,m)
  assert.equal(f.units.length,n)
  const paths=b=>accessPaths(b,3).filter(p=>p.row===id)
  const links=paths(b)
  assert.deepEqual(paths(block(1)),links)
  if(!way){
    // Arney Road already has individual front paths. Never duplicate them.
    const front=frontagePlan(b,m)
    assert.equal(links.length,0)
    assert([front,...front.terraces].every(p=>p.entry&&p.foot))
    continue
  }
  assert(!f.garage)
  const barriers=boundaryRuns(b,3)
  streetParking(b)
  const joined=new Set()
  for(const p of links){
    const {ax,az,bx,bz,half}=p
    assert.equal(p.way,way)
    assert(!p.drive&&p.joined&&half>=.53)
    assert(!trunkInPath(ax,az,bx,bz,half,world))
    const end=world.roadAt(bx,bz,.01,r=>r.id===way)
    if(end&&end.d<end.road.half-.05)joined.add(p)
    // Test the actual fill interval. A path mask can otherwise stop short
    // despite the centreline reaching both the bottom tread and the walk.
    const length=Math.hypot(bx-ax,bz-az)
    let painted=false
    accessFinish({save(){},restore(){},transform(){},fillRect(u,v,width,span){
      if(u<=-.51&&u+width>=.51&&v<-.12&&v+span>length+.12)painted=true
    }},p,false)
    assert(painted)
    const count=Math.ceil(length/.125)
    let last=groundAt(b,ax,az)
    for(let i=0;i<=count;i++){
      const x=ax+(bx-ax)*i/count,z=az+(bz-az)*i/count
      const h=groundAt(b,x,z)
      assert(Math.abs(h-last)<.07)
      last=h
      assert(!world.blocked(x,z,.44))
      assert(!barriers.some(q=>gap(q,x,z)<.55**2))
      for(const [,,u,,v,yaw] of b.cars){
        const d=(x-u)*Math.sin(yaw)+(z-v)*Math.cos(yaw)
        const t=(x-u)*Math.cos(yaw)-(z-v)*Math.sin(yaw)
        assert(Math.abs(d)>3.06||Math.abs(t)>1.42)
      }
      probes++
    }
    legs++
  }
  // Trace each path to a real way, including both right-angle joins.
  for(let changed=true;changed;){
    changed=false
    for(const p of links)if(!joined.has(p)){
      for(const q of joined)if(gap(q,p.bx,p.bz)<.02**2){
        joined.add(p)
        changed=true
        break
      }
    }
  }
  for(const {steps:s} of f.units){
    const {e}=s,d=s.depth+s.count*s.run
    const x=e.cx+e.nz*s.x+e.nx*d,z=e.cz-e.nx*s.x+e.nz*d
    const p=links.find(q=>Math.hypot(q.ax-x,q.az-z)<.005)
    assert(p&&joined.has(p),'unconnected bottom tread '+id+' at '+s.x)
    assert(Math.abs(s.base+s.y-s.count*s.rise-groundAt(b,x,z)-.132)<.159)
    homes++
  }
}
assert.equal(homes,14)
console.log({homes,legs,probes})
