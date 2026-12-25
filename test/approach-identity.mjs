// Check both the original and negative multi-part outline ranges. A sheet
// reorder or a retired neighbouring outline must leave the survey attached.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {approachRecords,approachReader} from '../src/auckland/streetscape-observations.js'
import {approachPacket} from '../scripts/auckland/approach-packet.mjs'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {nearSegment} from '../src/auckland/world.js'
import {frontageFences} from '../src/auckland/streetscape-fronts.js'
import vehicles from '../src/auckland/streetscape-vehicle-data.js'
import walks from '../src/auckland/streetscape-entrance-data.js'
import lawns from '../src/auckland/streetscape-entrance-lawns.js'
import paving from '../src/auckland/streetscape-side-paving.js'
import gardens from '../src/auckland/streetscape-side-gardens.js'

const getVehicle=approachReader(vehicles),getFoot=approachReader(walks,lawns)
for(const [pack,lawn,count] of [[vehicles,false,3175],[walks,false,895],[lawns,true,1009]]){
  const ids=new Set()
  for(const raw of Object.values(pack)){
    const records=[...approachRecords(raw,lawn)]
    assert(records.length>0)
    const out=[]
    for(const {id,stamp,code} of records){
      assert(!ids.has(id))
      ids.add(id)
      if(pack===vehicles)assert(!paving.has(id)&&!gardens.has(id),id)
      out.push(approachPacket(id,stamp,code))
    }
    assert.equal(Buffer.concat(out).toString('base64'),raw)
  }
  assert.equal(ids.size,count)
  assert([...ids].some(id=>id<0))
}

const {get,world,area}=district()
const cases=[
  ['2_0',3960920,'walk'],['10_4',4078717,'both'],['-8_-10',3803702,'walk'],['-1_-16',3801442,'walk'],
  ['10_17',-1180777056,'walk'],['-16_-9',-148239065729,'lane'],['-6_-25',3913637,'pad'],
  ['9_10',4132445,'lawn'],['6_8',4058470,'lawn'],['6_8',4110619,'lawn'],
  ['9_11',4161408,'lawn'],['-4_-13',3860282,'grass']
]
for(const [key,id,role] of cases){
  const s=get(key),r=s.b.find(v=>v[0]===id)
  const x=s.x+.1*r[1][0],z=s.z+.1*r[1][1]
  for(const read of role==='both'?[getVehicle,getFoot]:
      role==='walk'||role==='lawn'?[getFoot]:[getVehicle]){
    const pick=read({s,r})
    assert.equal(pick?.id,id)
    assert.equal(read({s:{...s,b:s.b.slice().reverse()},r}).stamp,pick.stamp)
    assert(!read({s:{...s,b:[...s.b,r.slice()]},r}))
    assert(!read({s:{...s,b:s.b.filter(v=>v!==r)},r}))
    assert(!read({s,r:r.slice()}))
  }
  area(x,z,150)
  const m=[...world.houses(x,z,48)].find(m=>m.id===id)
  const plan=frontagePlan(new District(world,x-15,z-15,30,0,1),m)
  if(role==='walk'||role==='both')assert(plan.foot.entranceWalk,id)
  if(role==='lawn')assert(plan.foot.lawnStart>0,id)
  if(role==='grass')assert(plan.foot&&!plan.drive,id)
  if(role==='both'||role==='pad'||role==='lane'){
    const p=plan.drive
    assert((role==='lane'?p.side:p.pad)&&p.fullPaving,id)
    const block=new District(world,(p.ax+p.bx)*.5-16,(p.az+p.bz)*.5-16,32,0,1)
    assert(accessPaths(block,3).includes(p))
    const lines=frontageFences(block,4)
    for(let i=0;i<=45;i++){
      const x=p.ax+(p.bx-p.ax)*i/45,z=p.az+(p.bz-p.az)*i/45
      assert(!world.blocked(x,z,.79,o=>o.id!==id),id)
      assert(!lines.some(e=>nearSegment(x,z,e.ax,e.az,e.bx,e.bz)<.72**2),id)
    }
  }
}
for(const [key,id] of [['-4_3',3766466],['9_10',4132008]]){
  const s=get(key)
  assert(!s.b.some(r=>r[0]===id))
  assert(!getVehicle({s,r:[id]}))
}
console.log({identityChecks:cases.length,retired:2})
