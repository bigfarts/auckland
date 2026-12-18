// node test/architecture-entrances.mjs
// Distinct tagged entrances and private walk terminals, with original
// survey coordinates rounded to the nearest millimetre for spot checks.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {recordedEntry,recordedRow} from '../src/auckland/architecture-entrances.js'
import records from '../src/auckland/architecture-entrance-data.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {lobbyLinks} from '../src/auckland/streetscape-attached.js'
import {lobbyEntries} from '../src/auckland/architecture-lobby-entry.js'
import {retailWalk} from '../src/auckland/architecture-walk.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {apartmentProfile} from '../src/auckland/architecture-apartment-plan.js'
import {arcades} from '../src/auckland/architecture-arcades.js'

const {world,area}=district()
let doors=0,privateEnds=0,units=0,bays=0,lobbies=0
function lookup(id,x,z){
  area(x,z,215)
  const m=[...world.houses(x,z,5,true)].find(h=>h.id===id)
  assert(m&&records.has(id),'missing entrance record '+id)
  const b=new District(world,m.x-36,m.z-36,72,0,1)
  return {b,m}
}

for(const [id,x,z,gap,role] of [
  [3858770,-4934.221,-13926.057,.06,4],[3948352,8192.905,-430.379,.05,1],
  [3804539,-609.2,-11808.75,.24,0],[3796378,-269.75,-11836.75,.47,0]
]){
  const {b,m}=lookup(id,x,z)
  const f=frontage(b,m),e=f.front,d=f.door
  const q=recordedEntry(m,e,d.t,-e.w*.5,e.w*.5)
  assert(q&&q.role===role&&Math.abs(q.t-d.t)<.003)
  assert(Math.hypot(x-d.x,z-d.z)<gap)
  assert(Math.abs(stepPlan(world,m,f).x-d.t)<.003)
  assert(!world.blocked(d.x+d.nx*.83,d.z+d.nz*.83,.47))
  const r=m.r.slice()
  r[1]=r[1].slice()
  r[1][0]++
  assert.equal(recordedEntry({...m,r},e,d.t,-e.w*.5,e.w*.5),undefined)
  if(role===0){
    assert(world.roadAt(d.x+d.nx,d.z+d.nz,1.1,s=>s.k===12,true))
    privateEnds++
  }else doors++
}

// Every observed dwelling on a straight terrace gets its own opening.
// Six houses on Arney Road already had numbers and retain their paths.
for(const [id,x,z,count] of [
  [-1040404203,-4292.627,-6967.268,6],[-1040968630,-4996.397,-5873.057,4],
  [-1040968628,-5044.686,-5856.921,4],[-1210224067,-13261.758,708.794,6]
]){
  const {b,m}=lookup(id,x,z)
  const f=frontage(b,m),observed=recordedRow(m,f.front)
  assert.equal(observed.length,count)
  assert.equal(f.units.length,count)
  for(const [i,u] of f.units.entries()){
    const t=u.door.t
    assert(Math.abs(observed[i].t-t)<.003&&Math.abs(t-u.steps.x)<.003)
    assert(t>u.l+.915&&t<u.r-.915)
    units++
  }
  if(id===-1210224067){
    const p=frontagePlan(b,m)
    assert([p,...p.terraces].length===count)
    assert([p,...p.terraces].every(a=>a.entry&&a.foot))
  }
}

// Two separate homes with opposing entrances. Do not move an existing
// street approach to the other side of the building.
{
  const {b,m}=lookup(-1343297229,10190.714,17698.942)
  const f=frontage(b,m),p=frontagePlan(b,m)
  assert(f.door.nx>.9&&p.entry&&p.foot)
}

for(const [id,x,z,gap] of [
  [-812725929,12000.051,16142.7,.015],[3922229,900.119,-128.033,.11],
  [-1090626654,928.608,-200.757,.06]
]){
  const {m}=lookup(id,x,z)
  const [d]=lobbyEntries(world,m),[link]=lobbyLinks(world,m)
  assert(d&&link&&Math.hypot(d.x-x,d.z-z)<gap)
  assert(Math.hypot(link.ax-d.x,link.az-d.z)<.001)
  lobbies++
}

for(const [id,x,z] of [
  [-331028958,11845.529,12625.9],[4013479,7801.666,6419.132],[3804942,-1481.426,-12052.365]
]){
  const {b,m}=lookup(id,x,z)
  const p=apartmentProfile(m,profile(m))
  const lines=retailWalk(m,world).lines||edges(corners(m.r[1],m.s))
  const fronts=arcades(b,m,lines,p)
  let hits=0
  for(const [e,a] of fronts)for(const u of a.units){
    const d=u.threshold
    if(!d||Math.hypot(x-d.x,z-d.z)>1.1)continue
    const delta=(x-d.x)*e.nz-(z-d.z)*e.nx
    assert(Math.abs(delta)<=d.width*.5+.004)
    assert.equal(u.entry,d.index)
    hits++
  }
  assert.equal(hits,1,'door must remain within its original shop on '+id)
  bays++
}
console.log({doors,privateEnds,units,lobbies,bays})
