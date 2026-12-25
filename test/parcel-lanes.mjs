// node test/parcel-lanes.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {backLanes,registeredLane} from '../src/auckland/streetscape-back-lanes.js'
import {boundaryRuns,frontageFixtures} from '../src/auckland/streetscape-fronts.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
import {nearSegment} from '../src/auckland/world-math.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {roadLayers} from '../src/auckland/paving.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import rows from '../src/auckland/streetscape-parcel-lanes.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'

const {world,area,get}=district()
let metres=0,surface=0,worst=0,count=0,probes=0
const owners=new Set()
for(const [key,records] of Object.entries(rows)){
  const s=get(key)
  for(const q of records){
    const [x,z]=q.frame
    area(x,z,175)
    const edge=backLanes(world,s).find(p=>p.backLane===q.owners[0])
    assert(edge&&edge.observed&&edge.drive&&!edge.joined&&edge.fullPaving&&edge.enclosed,key)
    const {ax,az,bx,bz,half}=edge,dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
    assert(half>=1.25&&half<=1.63&&length>20)
    assert(sealDistance(world,bx,bz,2)<-.12)
    assert(world.roadAt(bx,bz,1.15,r=>r.id===q.street&&r.name))
    assert(!trunkInPath(ax,az,bx,bz,half,world))
    const point=(u,t)=>[ax+(dx*t+dz*u)/length,az+(dz*t-dx*u)/length]
    const [X,Z]=point(0,length/2)
    const live=new District(world,X-52,Z-52,104,0,1)
    const {kerbs}=roadLayers(live,3)
    assert(kerbs.some(({x,z,rings})=>rings.some((ring,j)=>
      kerbOutline(live,x,z,ring,!!j,[edge],[]).events.some(e=>e.w>half))))
    // Collision, both fence passes and the guide segments themselves
    // must all be clear. The frontage guide across the mouth is allowed.
    const lines=[...lotLines(world,X,Z,68,1),...lotLines(world,X,Z,68,2)]
    const posts=frontageFixtures(live,10),paths=accessPaths(live)
    for(const tier of [0,1]){
      const b=tier?new District(world,X-52,Z-52,104,tier,1):live
      assert(accessPaths(b).includes(edge))
      lines.push(...boundaryRuns(b,8))
    }
    let previous
    for(let t=-.17;t<=length;t+=.23){
      const [x,z]=point(0,t)
      const near=(p,pad)=>nearSegment(x,z,p.ax,p.az,p.bx,p.bz)<(half+pad)**2
      assert(!world.blocked(x,z,half+.04),key+' wall')
      assert(!lines.some(p=>near(p,.03)),key+' partition')
      assert(!paths.some(p=>p!==edge&&near(p,p.half+.03)),key+' another approach')
      assert(!posts.some(p=>Math.hypot(p.x-x,p.z-z)<half+.15),key+' gate')
      const y=world.terrain(x,z)
      if(previous!=null)assert(Math.abs(y-previous)<.058)
      previous=y
    }
    // A stale guide, move of a neighbouring house, newly mapped lane,
    // missing parcel packet or a changed street cannot inherit the strip.
    assert(!registeredLane(world,{...s,parcels:null},q))
    assert(!registeredLane(world,s,{...q,guides:q.guides^1}))
    assert(!registeredLane(world,{...s,r:s.r.filter(r=>r[0]!==q.street)},q))
    const id=q.owners[0],plan=s.b.find(r=>r[0]===id)
    const moved=s.b.map(r=>r!==plan?r:[id,r[1].map((v,i)=>v+(i%2?0:1)),...r.slice(2)])
    assert(!registeredLane(world,{...s,b:moved},q))
    const way=[1,21,300,1,0,30,'',[ax-s.x,az-s.z,bx-s.x,bz-s.z].map(v=>Math.round(v*20))]
    assert(!registeredLane(world,{...s,r:[...s.r,way]},q))
    assert(registeredLane(world,{...s,b:[...s.b].reverse()},q))
    for(const id of q.owners)owners.add(id)
    metres+=length-.54
    surface+=(length-.54)*2*half
    count++
    const walk=walking(world)
    for(const side of [0,.8,-.8]){
      const r=walk((_,t)=>point(side,t),length+.18)
      assert(!r.blocked&&r.worst<.16,key+' '+id+' '+side+' '+JSON.stringify(r))
      probes+=r.probes
      worst=Math.max(worst,r.worst)
    }
  }
}
assert.deepEqual([count,Object.keys(rows).length,owners.size],[35,31,96])
console.log({count,pages:Object.keys(rows).length,homes:owners.size,metres,surface,probes,worst})
