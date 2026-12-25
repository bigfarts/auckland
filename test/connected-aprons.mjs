// node test/connected-aprons.mjs
// Trace the physical panels and the route from the road back to the door.
// All positions stay in registered metres, independent of camera distance.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {aprons} from '../src/auckland/architecture-apron-sites.js'
import {slabEntry} from '../src/auckland/architecture-slab-links.js'
import {nearSegment} from '../src/auckland/world.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {clearShutter} from '../scripts/auckland/driveway-shutter.mjs'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'

const {world,area}=district()
area(14108,13678,464)
const houses=new Map([...world.houses(14108,13678,450)].map(m=>[m.id,m]))
const walk=walking(world)
const gap=(x,z,p)=>Math.sqrt(nearSegment(x,z,p.ax,p.az,p.bx,p.bz))
let maxRise=0,sampled=0,panels=0,arms=0
function trace(a,c,x,z,id){
  const len=Math.hypot(a-x,c-z)
  if(len<.45)return
  const r=walk((_,d)=>[a+(x-a)*d/len,c+(z-c)*d/len],len)
  assert(!r.blocked&&r.worst<.211,'Blocked route '+[id,a,c,x,z,r.worst])
  maxRise=Math.max(maxRise,r.worst)
  sampled+=r.probes
}

for(const [id,p] of aprons){
  const m=houses.get(id)
  assert(m)
  const sides=edges(corners(m.r[1],m.s))
  const b=new District(world,m.x-21,m.z-21,42,0,1)
  const q=frontagePlan(b,m),f=q.f
  const g=f.wing?.garage??f.garage,d=q.drive,foot=q.foot,door=f.door
  assert(f.slab&&door&&g&&foot&&d?.observed&&foot.observed,'Unregistered crossing '+id)
  assert.equal(!!f.wing,p.garage[0]!==p.front)
  assert(!(f.wing&&f.garage))
  assert(f.front.x===sides[p.front].x&&f.front.z===sides[p.front].z)
  assert(Math.abs(door.t-p.door)<.006)
  assert(Math.abs(g.t-p.garage[1])<.006&&g.w===p.garage[2])
  assert.equal(q.paths.filter(r=>r.drive&&!r.joined).length,1)
  const pad=f.slab.pad
  assert(gap(g.x,g.z,pad)<pad.half-g.w*.5+.01)
  assert(gap(d.ax,d.az,pad)<pad.half)
  for(const t of [-d.half,0,d.half]){
    const s=sealDistance(world,d.bx+t*g.nz,d.bz-t*g.nx,3)
    assert(s<-.06&&s> -1.55)
  }
  for(const level of [0,1]){
    const home=new District(world,m.x-.02,m.z-.02,.04,level,1)
    homes(home)
    const pack=home.finish()
    assert(clearShutter(pack,m,g),'Shutter '+[id,level])
    assert(pack.parts.every(a=>a.p.every(Number.isFinite)))
    assert(pack.gardenSteps?.some(a=>a.lip&&Math.hypot(a.x-g.x,a.z-g.z)<.55),'Missing sill '+[id,level])
    panels++
  }
  trace(g.x,g.z,d.ax,d.az,id)
  trace(d.ax,d.az,d.bx,d.bz,id)
  trace(door.x,door.z,foot.bx,foot.bz,id)
  if(foot.joined)trace(foot.bx,foot.bz,d.ax,d.az,id)
  if(f.wing)arms++

  // A stale outline, relabelled way or a verified opening takes priority.
  const [index,station,bay,width]=p.prior
  const provisional=()=>({...f,front:sides[index],door:{...door,t:station*.01},
    garage:bay==null?null:{t:bay*.01,w:width*.01,inferred:true},wing:undefined,slab:undefined})
  function replay(model,patch){
    const candidate={...provisional(),...patch}
    slabEntry(world,model,sides,candidate)
    return !!candidate.slab
  }
  assert(replay(m))
  assert(!replay(m,{door:{...door,t:station*.01,observed:{}}}))
  const ring=m.r[1].slice()
  ring[0]++
  assert(!replay({...m,r:[id,ring,...m.r.slice(2)]}))
  assert(!replay(m,{near:{road:{...f.near.road,id:-1}}}))
}
assert.equal(aprons.length,44)
console.log({homes:aprons.length,panels,arms,sampled,maxRise})
