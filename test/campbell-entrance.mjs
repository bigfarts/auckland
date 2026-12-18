// Completed Lorne and Mayoral Drive pedestrian surfaces and doors.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {publicFloor,publicBlocked} from '../src/auckland/architecture-public-walk.js'
import {campbellPoint as pt,stepPoint as step,campbell as p,campbellLocal} from '../src/auckland/architecture-campbell-plan.js'
import {completedCampbell} from '../src/auckland/architecture-campbell-mass.js'
import {retailEntrances} from '../src/auckland/architecture-lobby-entry.js'
import {campbellEntry} from '../src/auckland/architecture-campbell-entry.js'
import {treesIn} from '../src/auckland/forest.js'

const {area,world}=district()
area(1380,-410,500)
let steps=0,foyer=0,shops=0
function free([x,z]){
  assert(!publicBlocked(x,z,.22),'fixture at '+[x,z])
  assert(!world.blocked(x,z,.22,m=>!insideArcade(m,x,z,.22,world)),'wall at '+[x,z])
  return publicFloor(x,z,world)
}
for(const v of [-1.96,-1.45,-.965,-.344,.346,.966,1.43,1.96]){
  let prev=27.383,n=0
  for(let i=-11;i<=41;i++){
    const y=free(step(i*.1,v))
    assert(y>=prev&&y-prev<.16)
    if(y>prev)n++
    prev=y;steps++
  }
  assert.equal(n,9)
  assert.equal(prev,28.812)
}
for(const u of [55.18,55.72,56.26]){
  for(let i=17;i<=124;i++){
    const y=free(pt(u,i*.1))
    assert(Math.abs(y-26.99)<.007)
    foyer++
  }
}
// Traverse the southern end of the forecourt. The other end is
// retained above Lorne Street by a headwall.
for(const v of [2.02,2.67,3.32])for(let i=0;i<=83;i++){
  free(pt(55.18+i*.1,v))
  foyer++
}
for(const [x,z] of [pt(53.02,4.2),pt(62.31,4.61),pt(54.2,1.29),step(1,0)])
  assert(publicBlocked(x,z,.22))
const m=[...world.houses(1381,-411,33)].find(m=>m.id===p.id)
assert(m&&completedCampbell(m.r))
const doors=retailEntrances(world,m)
assert.equal(doors.length,2)
for(const d of doors){
  const b=new District(world,d.x-24,d.z-24,48,0,1)
  const site=new PlantingSite(b)
  for(const n of [-.52,0,.52])for(let i=0;i<=16;i++){
    const v=.46+i*.07
    const x=d.x+d.nz*n+d.nx*v,z=d.z-d.nx*n+d.nz*v
    free([x,z])
    assert(site.paved(x,z),'bare approach '+[x,z])
    shops++
  }
}
// Reach the public counter, stop at the hatch and leave space around
// the pots, café and lounge furniture. Check both worker detail levels.
for(const v of [6.18,7.365,8.436])for(let i=0;i<=50;i++){
  const y=free(pt(55.87-i*.1,v))
  assert(Math.abs(y-26.992)<.003)
  foyer++
}
for(const [u,v] of [[50.417,7.49],[50.927,9.522],[51.039,10.11],[54.43,12.145],[60.197,8.4],[61.331,11.811]])
  assert(publicBlocked(...pt(u,v),.22))
for(const level of [0,1]){
  const b=new District(world,1320,-480,60,level,1)
  campbellEntry(b)
  const {parts}=b.finish()
  assert.equal(parts.filter(q=>q.id==='campbell').length,1)
  assert(!parts.some(q=>q.id==='archSign'),'self-lit furniture or flooring')
  const q=parts.find(q=>q.id==='campbell')
  const finishes=new Set()
  for(let j=0;j<q.u.length;j+=2)finishes.add(Math.floor(q.u[j]/64))
  for(const key of [1,2,3,4,6,7,9,10])assert(finishes.has(key),'finish '+key)
  assert(q.p.every(Number.isFinite)&&q.c.every(Number.isFinite)&&q.u.every(Number.isFinite))
  assert(q.i.every(i=>i<q.p.length/3))
  for(let j=0;j<q.n.length;j+=3)
    assert(Math.abs(Math.hypot(q.n[j],q.n[j+1],q.n[j+2])-127)<1.3,'surface normal')
}
// These planter boxes straddle a tile edge. Build both owners.
const counts=[]
for(const level of [0,1]){
  let plants=0
  for(const x of [1320,1380]){
    const b=new District(world,x,-420,60,level,1)
    treesIn(b)
    plants+=b.crowns.filter(t=>{
      if(!t.vessel)return false
      const [u,v]=campbellLocal(x+t.x,t.z-420)
      return u>50.41&&u<63.66&&v>1.269&&v<6.998
    }).length
  }
  counts.push(plants)
}
assert.deepEqual(counts,[22,22])
console.log({steps,foyer,shops,plants:counts})
